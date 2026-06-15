import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product } from '../products/schemas/product.schema';
import { InventoryMovementsService } from '../inventory-movements/inventory-movements.service';
import {
  ProductStockMovement,
  ProductStockMovementDocument,
  ProductStockMovementType,
} from './schemas/product-stock-movement.schema';
import { CountersService } from '../counters/counters.service';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import { StockLocationsService } from '../stock-locations/stock-locations.service';

type OrderProductItem = {
  productId: number;
  productName: string;
  sku: string;
  productUnit?: string;
  quantity: number;
  outputLocationId?: number | null;
  outputLocationName?: string | null;
};

type ProductMovementInput = {
  productItemId: number;
  productName: string;
  productSku: string;
  productUnit: string;
  quantity: number;
  locationId?: number | null;
  locationName?: string | null;
};

export type ProductionOutputSummary = {
  productItemId: number;
  productName: string;
  productSku: string;
  productUnit: string;
  quantityToProduce: number;
  quantityAdded: number;
  currentStock: number;
  hasBeenAdded: boolean;
  outputLocationId?: number | null;
  outputLocationName?: string | null;
};

export type ProductStockMovementContext = {
  actorUserId?: number | null;
  actorName?: string | null;
  jobNumber?: string;
  orderNumber?: string;
  companyId?: number;
  locationId?: number | null;
};

@Injectable()
export class ProductStockMovementsService {
  constructor(
    @InjectModel(ProductStockMovement.name)
    private readonly movementModel: Model<ProductStockMovementDocument>,
    @InjectModel(Product.name)
    private readonly itemModel: Model<Product>,
    private readonly inventoryMovementsService: InventoryMovementsService,
    private readonly countersService: CountersService,
    private readonly stockLocationsService: StockLocationsService,
  ) {}

  private roundQuantity(value: number): number {
    return Math.round(value * 10000) / 10000;
  }

  private aggregateOrderItems(
    items: OrderProductItem[],
  ): ProductMovementInput[] {
    const stockMap = new Map<number, ProductMovementInput>();

    for (const item of items) {
      const currentItem = stockMap.get(item.productId);

      if (currentItem) {
        currentItem.quantity = this.roundQuantity(
          currentItem.quantity + item.quantity,
        );
        continue;
      }

      stockMap.set(item.productId, {
        productItemId: item.productId,
        productName: item.productName,
        productSku: item.sku,
        productUnit: item.productUnit ?? 'pcs',
        quantity: this.roundQuantity(item.quantity),
        locationId: item.outputLocationId ?? null,
        locationName: item.outputLocationName ?? null,
      });
    }

    return Array.from(stockMap.values());
  }

  private async getProductOutputItems(
    orderItems: OrderProductItem[],
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<ProductMovementInput[]> {
    const aggregatedItems = this.aggregateOrderItems(orderItems);
    const productIds = aggregatedItems.map((item) => item.productItemId);
    const productItems = await this.itemModel
      .find({ companyId, id: { $in: productIds }, itemType: 'Product' })
      .lean();
    const productById = new Map(productItems.map((item) => [item.id, item]));

    return aggregatedItems
      .filter((item) => productById.has(item.productItemId))
      .map((item) => {
        const product = productById.get(item.productItemId);

        return {
          ...item,
          productName: product?.name ?? item.productName,
          productSku: product?.sku ?? item.productSku,
          productUnit: product?.unit ?? 'pcs',
          locationId: item.locationId ?? null,
          locationName: item.locationName ?? null,
        };
      });
  }

  private async createMovement(
    productionJobId: number,
    productItemId: number,
    quantity: number,
    movementType: ProductStockMovementType,
    companyId = DEFAULT_COMPANY_ID,
    locationId?: number | null,
    locationName?: string | null,
  ): Promise<number> {
    const lastMovement = await this.movementModel
      .findOne()
      .sort({ id: -1 })
      .lean();
    const nextId = await this.countersService.next(
      'productStockMovements',
      lastMovement?.id ?? 0,
    );

    await this.movementModel.create({
      id: nextId,
      companyId,
      productionJobId,
      productItemId,
      quantity: this.roundQuantity(quantity),
      movementType,
      locationId: locationId ?? null,
      locationName: locationName ?? null,
      createdAt: new Date().toISOString(),
    });

    return nextId;
  }

  private async refreshProductStatus(
    productItemId: number,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
    const product = await this.itemModel.findOne({
      id: productItemId,
      companyId,
      itemType: 'Product',
    });

    if (!product) {
      return;
    }

    product.status = product.stock === 0 ? 'Out of Stock' : 'Active';
    await product.save();
  }

  async getActiveOutputsByProductionJob(
    productionJobId: number,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<Map<number, number>> {
    const movements = await this.movementModel
      .find({ productionJobId, companyId })
      .sort({ id: 1 })
      .lean();
    const activeOutputs = new Map<number, number>();

    for (const movement of movements) {
      const currentQuantity = activeOutputs.get(movement.productItemId) ?? 0;
      const nextQuantity =
        movement.movementType === 'Add'
          ? currentQuantity + movement.quantity
          : currentQuantity - movement.quantity;

      activeOutputs.set(
        movement.productItemId,
        this.roundQuantity(nextQuantity),
      );
    }

    for (const [productItemId, quantity] of activeOutputs.entries()) {
      if (quantity <= 0) {
        activeOutputs.delete(productItemId);
      }
    }

    return activeOutputs;
  }

  async hasActiveOutputs(
    productionJobId: number,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<boolean> {
    const activeOutputs = await this.getActiveOutputsByProductionJob(
      productionJobId,
      companyId,
    );

    return Array.from(activeOutputs.values()).some((quantity) => quantity > 0);
  }

  async getOutputSummaryForProductionJob(
    productionJobId: number,
    orderItems: OrderProductItem[],
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<ProductionOutputSummary[]> {
    const outputItems = await this.getProductOutputItems(orderItems, companyId);
    const activeOutputs = await this.getActiveOutputsByProductionJob(
      productionJobId,
      companyId,
    );
    const productIds = outputItems.map((item) => item.productItemId);
    const products = await this.itemModel
      .find({ companyId, id: { $in: productIds }, itemType: 'Product' })
      .lean();
    const productById = new Map(products.map((item) => [item.id, item]));

    return outputItems.map((item) => {
      const product = productById.get(item.productItemId);
      const quantityAdded = activeOutputs.get(item.productItemId) ?? 0;

      return {
        productItemId: item.productItemId,
        productName: product?.name ?? item.productName,
        productSku: product?.sku ?? item.productSku,
        productUnit: product?.unit ?? item.productUnit,
        quantityToProduce: item.quantity,
        quantityAdded,
        currentStock: product?.stock ?? 0,
        hasBeenAdded: quantityAdded > 0,
        outputLocationId: item.locationId ?? null,
        outputLocationName: item.locationName ?? null,
      };
    });
  }

  async addForProductionJob(
    productionJobId: number,
    orderItems: OrderProductItem[],
    context: ProductStockMovementContext = {},
  ): Promise<boolean> {
    const companyId = context.companyId ?? DEFAULT_COMPANY_ID;
    const productsToAdd = await this.getProductOutputItems(
      orderItems,
      companyId,
    );

    if (productsToAdd.length === 0) {
      return false;
    }

    if (await this.hasActiveOutputs(productionJobId, companyId)) {
      return false;
    }

    const addedProducts: ProductMovementInput[] = [];
    const createdInventoryMovementIds: number[] = [];
    const createdProductionMovementIds: number[] = [];
    try {
      for (const product of productsToAdd) {
        const outputLocation =
          await this.stockLocationsService.getLocationOrDefault(
            companyId,
            product.locationId ?? context.locationId,
          );
        const stockItem = await this.itemModel.findOne({
          id: product.productItemId,
          companyId,
          itemType: 'Product',
        });

        if (!stockItem) {
          throw new NotFoundException(
            `Product with ID ${product.productItemId} was not found.`,
          );
        }

        const balanceChange =
          await this.stockLocationsService.adjustStockBalance({
            companyId,
            itemId: product.productItemId,
            locationId: outputLocation.id,
            quantityChange: product.quantity,
          });
        addedProducts.push({
          ...product,
          locationId: outputLocation.id,
          locationName: outputLocation.name,
        });
        const inventoryMovement =
          await this.inventoryMovementsService.createMovement({
            itemId: stockItem.id,
            itemName: stockItem.name,
            itemType: 'Product',
            itemUnit: stockItem.unit,
            movementType: 'Production Completed',
            quantityChange: this.roundQuantity(product.quantity),
            stockBefore: balanceChange.locationStockBefore,
            stockAfter: balanceChange.locationStockAfter,
            locationId: outputLocation.id,
            locationName: outputLocation.name,
            reason: 'Added after production completion',
            message: context.jobNumber
              ? `${stockItem.name} was added into ${outputLocation.name} after completing ${context.jobNumber}.`
              : `${stockItem.name} was added into ${outputLocation.name} after production completion.`,
            relatedEntityType: 'productionJob',
            relatedEntityId: productionJobId,
            actorUserId: context.actorUserId ?? null,
            actorName: context.actorName ?? null,
            companyId,
          });
        createdInventoryMovementIds.push(inventoryMovement.id);
        createdProductionMovementIds.push(
          await this.createMovement(
            productionJobId,
            product.productItemId,
            product.quantity,
            'Add',
            companyId,
            outputLocation.id,
            outputLocation.name,
          ),
        );
      }

      return true;
    } catch (error) {
      for (const product of addedProducts.reverse()) {
        await this.stockLocationsService.adjustStockBalance({
          companyId,
          itemId: product.productItemId,
          locationId: product.locationId ?? context.locationId,
          quantityChange: -product.quantity,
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

  async reverseForProductionJob(
    productionJobId: number,
    context: ProductStockMovementContext = {},
  ): Promise<boolean> {
    const companyId = context.companyId ?? DEFAULT_COMPANY_ID;
    const movements = await this.movementModel
      .find({ productionJobId, companyId })
      .sort({ id: 1 })
      .lean();
    const activeByProductLocation = new Map<
      string,
      {
        productItemId: number;
        quantity: number;
        locationId?: number | null;
        locationName?: string | null;
      }
    >();

    for (const movement of movements) {
      const key = `${movement.productItemId}:${movement.locationId ?? context.locationId ?? 0}`;
      const current = activeByProductLocation.get(key) ?? {
        productItemId: movement.productItemId,
        quantity: 0,
        locationId: movement.locationId ?? context.locationId ?? null,
        locationName: movement.locationName ?? null,
      };
      current.quantity = this.roundQuantity(
        current.quantity +
          (movement.movementType === 'Add'
            ? movement.quantity
            : -movement.quantity),
      );
      activeByProductLocation.set(key, current);
    }

    const productsToReverse = Array.from(
      activeByProductLocation.values(),
    ).filter((movement) => movement.quantity > 0);

    if (productsToReverse.length === 0) {
      return false;
    }

    const reversedProducts: ProductMovementInput[] = [];
    const createdInventoryMovementIds: number[] = [];
    const createdProductionMovementIds: number[] = [];

    try {
      for (const product of productsToReverse) {
        const stockItem = await this.itemModel.findOne({
          id: product.productItemId,
          companyId,
          itemType: 'Product',
        });

        if (!stockItem) {
          throw new NotFoundException(
            `Product with ID ${product.productItemId} was not found.`,
          );
        }

        const available = await this.stockLocationsService.getAvailableQuantity(
          companyId,
          product.productItemId,
          product.locationId ?? context.locationId,
        );

        if (available.quantity < product.quantity) {
          throw new BadRequestException(
            `Finished stock for ${stockItem.name} in ${available.location.name} is lower than the amount added by this production job.`,
          );
        }

        const balanceChange =
          await this.stockLocationsService.adjustStockBalance({
            companyId,
            itemId: product.productItemId,
            locationId: available.location.id,
            quantityChange: -product.quantity,
          });
        reversedProducts.push({
          productItemId: product.productItemId,
          productName: stockItem.name,
          productSku: stockItem.sku,
          productUnit: stockItem.unit,
          quantity: product.quantity,
          locationId: available.location.id,
          locationName: available.location.name,
        });
        const inventoryMovement =
          await this.inventoryMovementsService.createMovement({
            itemId: stockItem.id,
            itemName: stockItem.name,
            itemType: 'Product',
            itemUnit: stockItem.unit,
            movementType: 'Production Reopened',
            quantityChange: -this.roundQuantity(product.quantity),
            stockBefore: balanceChange.locationStockBefore,
            stockAfter: balanceChange.locationStockAfter,
            locationId: available.location.id,
            locationName: available.location.name,
            reason: 'Reduced after reopening production',
            message: context.jobNumber
              ? `${stockItem.name} was reduced from ${available.location.name} after reopening ${context.jobNumber}.`
              : `${stockItem.name} was reduced from ${available.location.name} after reopening production.`,
            relatedEntityType: 'productionJob',
            relatedEntityId: productionJobId,
            actorUserId: context.actorUserId ?? null,
            actorName: context.actorName ?? null,
            companyId,
          });
        createdInventoryMovementIds.push(inventoryMovement.id);
        createdProductionMovementIds.push(
          await this.createMovement(
            productionJobId,
            product.productItemId,
            product.quantity,
            'Reverse',
            companyId,
            available.location.id,
            available.location.name,
          ),
        );
      }

      return true;
    } catch (error) {
      for (const product of reversedProducts.reverse()) {
        await this.stockLocationsService.adjustStockBalance({
          companyId,
          itemId: product.productItemId,
          locationId: product.locationId ?? context.locationId,
          quantityChange: product.quantity,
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
