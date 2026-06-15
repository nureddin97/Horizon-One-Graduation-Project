import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product } from '../products/schemas/product.schema';
import { ProductionMaterialRequirementSummary } from '../material-requirements/material-requirements.service';
import { InventoryMovementsService } from '../inventory-movements/inventory-movements.service';
import {
  MaterialStockMovement,
  MaterialStockMovementDocument,
  MaterialStockMovementType,
} from './schemas/material-stock-movement.schema';
import { CountersService } from '../counters/counters.service';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import { StockLocationsService } from '../stock-locations/stock-locations.service';

type MaterialMovementInput = {
  materialItemId: number;
  materialName: string;
  quantity: number;
  locationId?: number | null;
  locationName?: string | null;
};

export type ProductionStockMovementContext = {
  actorUserId?: number | null;
  actorName?: string | null;
  jobNumber?: string;
  orderNumber?: string;
  companyId?: number;
  locationId?: number | null;
};

@Injectable()
export class MaterialStockMovementsService {
  constructor(
    @InjectModel(MaterialStockMovement.name)
    private readonly movementModel: Model<MaterialStockMovementDocument>,
    @InjectModel(Product.name)
    private readonly itemModel: Model<Product>,
    private readonly inventoryMovementsService: InventoryMovementsService,
    private readonly countersService: CountersService,
    private readonly stockLocationsService: StockLocationsService,
  ) {}

  private roundQuantity(value: number): number {
    return Math.round(value * 10000) / 10000;
  }

  private async createMovement(
    productionJobId: number,
    materialItemId: number,
    quantity: number,
    movementType: MaterialStockMovementType,
    companyId = DEFAULT_COMPANY_ID,
    locationId?: number | null,
    locationName?: string | null,
  ): Promise<number> {
    const lastMovement = await this.movementModel
      .findOne()
      .sort({ id: -1 })
      .lean();
    const nextId = await this.countersService.next(
      'materialStockMovements',
      lastMovement?.id ?? 0,
    );

    await this.movementModel.create({
      id: nextId,
      companyId,
      productionJobId,
      materialItemId,
      quantity: this.roundQuantity(quantity),
      movementType,
      locationId: locationId ?? null,
      locationName: locationName ?? null,
      createdAt: new Date().toISOString(),
    });

    return nextId;
  }

  private async refreshMaterialStatus(
    materialItemId: number,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
    const material = await this.itemModel.findOne({
      id: materialItemId,
      companyId,
      itemType: 'Material',
    });

    if (!material) {
      return;
    }

    material.status = material.stock === 0 ? 'Out of Stock' : 'Active';
    await material.save();
  }

  async getActiveDeductionsByProductionJob(
    productionJobId: number,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<Map<number, number>> {
    const movements = await this.movementModel
      .find({ productionJobId, companyId })
      .sort({ id: 1 })
      .lean();
    const activeDeductions = new Map<number, number>();

    for (const movement of movements) {
      const currentQuantity =
        activeDeductions.get(movement.materialItemId) ?? 0;
      const nextQuantity =
        movement.movementType === 'Deduct'
          ? currentQuantity + movement.quantity
          : currentQuantity - movement.quantity;

      activeDeductions.set(
        movement.materialItemId,
        this.roundQuantity(nextQuantity),
      );
    }

    for (const [materialItemId, quantity] of activeDeductions.entries()) {
      if (quantity <= 0) {
        activeDeductions.delete(materialItemId);
      }
    }

    return activeDeductions;
  }

  async hasActiveDeductions(
    productionJobId: number,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<boolean> {
    const activeDeductions = await this.getActiveDeductionsByProductionJob(
      productionJobId,
      companyId,
    );

    return Array.from(activeDeductions.values()).some(
      (quantity) => quantity > 0,
    );
  }

  async assertEnoughStock(
    materials: ProductionMaterialRequirementSummary[],
    companyId = DEFAULT_COMPANY_ID,
    locationId?: number | null,
  ): Promise<void> {
    const missingMaterials: Array<
      ProductionMaterialRequirementSummary & { locationStock?: number }
    > = [];

    for (const material of materials) {
      const available = await this.stockLocationsService.getAvailableQuantity(
        companyId,
        material.materialItemId,
        locationId,
      );

      if (available.quantity < material.quantityNeeded) {
        missingMaterials.push({
          ...material,
          locationStock: available.quantity,
        });
      }
    }

    if (missingMaterials.length === 0) {
      return;
    }

    const missingText = missingMaterials
      .map(
        (material) =>
          `${material.materialName} is missing ${material.shortageQuantity} ${material.materialUnit}`,
      )
      .join(', ');

    throw new BadRequestException(
      `Not enough materials to complete production. ${missingText}.`,
    );
  }

  async deductForProductionJob(
    productionJobId: number,
    materials: ProductionMaterialRequirementSummary[],
    context: ProductionStockMovementContext = {},
  ): Promise<boolean> {
    const companyId = context.companyId ?? DEFAULT_COMPANY_ID;
    const materialsToDeduct = materials
      .filter((material) => material.quantityNeeded > 0)
      .map((material) => ({
        materialItemId: material.materialItemId,
        materialName: material.materialName,
        quantity: material.quantityNeeded,
      }));

    if (materialsToDeduct.length === 0) {
      return false;
    }

    if (await this.hasActiveDeductions(productionJobId, companyId)) {
      return false;
    }

    const sourceLocation =
      await this.stockLocationsService.getLocationOrDefault(
        companyId,
        context.locationId,
      );

    await this.assertEnoughStock(materials, companyId, sourceLocation.id);

    const appliedMaterials: MaterialMovementInput[] = [];
    const createdInventoryMovementIds: number[] = [];
    const createdProductionMovementIds: number[] = [];

    try {
      for (const material of materialsToDeduct) {
        const stockItem = await this.itemModel.findOne({
          id: material.materialItemId,
          companyId,
          itemType: 'Material',
        });

        if (!stockItem) {
          throw new BadRequestException(
            `Not enough materials to complete production. ${material.materialName} is not available in enough stock.`,
          );
        }

        const balanceChange =
          await this.stockLocationsService.adjustStockBalance({
            companyId,
            itemId: material.materialItemId,
            locationId: sourceLocation.id,
            quantityChange: -material.quantity,
          });
        appliedMaterials.push(material);
        const inventoryMovement =
          await this.inventoryMovementsService.createMovement({
            itemId: stockItem.id,
            itemName: stockItem.name,
            itemType: 'Material',
            itemUnit: stockItem.unit,
            movementType: 'Material Used',
            quantityChange: -this.roundQuantity(material.quantity),
            stockBefore: balanceChange.locationStockBefore,
            stockAfter: balanceChange.locationStockAfter,
            locationId: sourceLocation.id,
            locationName: sourceLocation.name,
            reason: 'Used in production',
            message: context.jobNumber
              ? `${stockItem.name} was used from ${sourceLocation.name} for ${context.jobNumber}.`
              : `${stockItem.name} was used from ${sourceLocation.name} in production.`,
            relatedEntityType: 'productionJob',
            relatedEntityId: productionJobId,
            actorUserId: context.actorUserId ?? null,
            actorName: context.actorName ?? null,
          });
        createdInventoryMovementIds.push(inventoryMovement.id);
      }

      for (const material of appliedMaterials) {
        createdProductionMovementIds.push(
          await this.createMovement(
            productionJobId,
            material.materialItemId,
            material.quantity,
            'Deduct',
            companyId,
            sourceLocation.id,
            sourceLocation.name,
          ),
        );
      }

      return true;
    } catch (error) {
      for (const material of appliedMaterials.reverse()) {
        await this.stockLocationsService.adjustStockBalance({
          companyId,
          itemId: material.materialItemId,
          locationId: sourceLocation.id,
          quantityChange: material.quantity,
        });
      }
      await this.inventoryMovementsService.removeMovementsByIds(
        createdInventoryMovementIds,
      );
      await this.movementModel.deleteMany({
        id: { $in: createdProductionMovementIds },
        companyId,
      });

      throw error;
    }
  }

  async restoreForProductionJob(
    productionJobId: number,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<boolean> {
    return this.restoreForProductionJobWithContext(productionJobId, {
      companyId,
    });
  }

  async restoreForProductionJobWithContext(
    productionJobId: number,
    context: ProductionStockMovementContext = {},
  ): Promise<boolean> {
    const companyId = context.companyId ?? DEFAULT_COMPANY_ID;
    const movements = await this.movementModel
      .find({ productionJobId, companyId })
      .sort({ id: 1 })
      .lean();
    const activeByMaterialLocation = new Map<
      string,
      {
        materialItemId: number;
        quantity: number;
        locationId?: number | null;
        locationName?: string | null;
      }
    >();

    for (const movement of movements) {
      const key = `${movement.materialItemId}:${movement.locationId ?? context.locationId ?? 0}`;
      const current = activeByMaterialLocation.get(key) ?? {
        materialItemId: movement.materialItemId,
        quantity: 0,
        locationId: movement.locationId ?? context.locationId ?? null,
        locationName: movement.locationName ?? null,
      };
      current.quantity = this.roundQuantity(
        current.quantity +
          (movement.movementType === 'Deduct'
            ? movement.quantity
            : -movement.quantity),
      );
      activeByMaterialLocation.set(key, current);
    }

    const materialsToRestore = Array.from(
      activeByMaterialLocation.values(),
    ).filter((movement) => movement.quantity > 0);

    if (materialsToRestore.length === 0) {
      return false;
    }

    const restoredMaterials: MaterialMovementInput[] = [];
    const createdInventoryMovementIds: number[] = [];
    const createdProductionMovementIds: number[] = [];

    try {
      for (const material of materialsToRestore) {
        const stockItem = await this.itemModel.findOne({
          id: material.materialItemId,
          companyId,
          itemType: 'Material',
        });

        if (!stockItem) {
          throw new NotFoundException(
            `Material with ID ${material.materialItemId} was not found.`,
          );
        }

        const balanceChange =
          await this.stockLocationsService.adjustStockBalance({
            companyId,
            itemId: material.materialItemId,
            locationId: material.locationId ?? context.locationId,
            quantityChange: material.quantity,
          });
        restoredMaterials.push({
          materialItemId: material.materialItemId,
          materialName: stockItem.name,
          quantity: material.quantity,
          locationId: balanceChange.location.id,
          locationName: balanceChange.location.name,
        });
        const inventoryMovement =
          await this.inventoryMovementsService.createMovement({
            itemId: stockItem.id,
            itemName: stockItem.name,
            itemType: 'Material',
            itemUnit: stockItem.unit,
            movementType: 'Material Returned',
            quantityChange: this.roundQuantity(material.quantity),
            stockBefore: balanceChange.locationStockBefore,
            stockAfter: balanceChange.locationStockAfter,
            locationId: balanceChange.location.id,
            locationName: balanceChange.location.name,
            reason: 'Returned after reopening production',
            message: context.jobNumber
              ? `${stockItem.name} was returned to ${balanceChange.location.name} after reopening ${context.jobNumber}.`
              : `${stockItem.name} was returned to ${balanceChange.location.name} after reopening production.`,
            relatedEntityType: 'productionJob',
            relatedEntityId: productionJobId,
            actorUserId: context.actorUserId ?? null,
            actorName: context.actorName ?? null,
            companyId,
          });
        createdInventoryMovementIds.push(inventoryMovement.id);
      }

      for (const material of restoredMaterials) {
        createdProductionMovementIds.push(
          await this.createMovement(
            productionJobId,
            material.materialItemId,
            material.quantity,
            'Restore',
            companyId,
            material.locationId,
            material.locationName,
          ),
        );
      }

      return true;
    } catch (error) {
      for (const material of restoredMaterials.reverse()) {
        await this.stockLocationsService.adjustStockBalance({
          companyId,
          itemId: material.materialItemId,
          locationId: material.locationId ?? context.locationId,
          quantityChange: -material.quantity,
        });
      }
      await this.inventoryMovementsService.removeMovementsByIds(
        createdInventoryMovementIds,
      );
      await this.movementModel.deleteMany({
        id: { $in: createdProductionMovementIds },
        companyId,
      });

      throw error;
    }
  }
}
