import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product } from '../products/schemas/product.schema';
import { User } from '../users/schemas/user.schema';
import { CreateMaterialRequirementDto } from './dto/create-material-requirement.dto';
import {
  MaterialRequirement,
  MaterialRequirementDocument,
} from './schemas/material-requirement.schema';
import { getItemStockSnapshot } from '../items/item-stock.utils';
import {
  PurchaseOrderPlanningService,
  PurchaseSuggestion,
} from '../purchase-orders/purchase-order-planning.service';
import { SupplierMaterialLinkView } from '../supplier-material-links/supplier-material-links.service';
import { CountersService } from '../counters/counters.service';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import {
  getQuantityValidationMessage,
  isValidQuantityForUnit,
  roundQuantityForUnit,
} from '../items/item-unit.utils';
import {
  CUSTOMER_ITEM_ORDER_ROLES,
  MANAGEMENT_ROLES,
  hasRole,
} from '../auth/role.constants';
import { StockLocationsService } from '../stock-locations/stock-locations.service';

type OrderMaterialSourceItem = {
  productId: number;
  quantity: number;
};

export type MaterialRequirementView = {
  id: number;
  productItemId: number;
  materialItemId: number;
  quantityPerUnit: number;
  productUnit: string;
  materialUnit: string;
  materialName: string;
  materialSku: string;
  materialCategory: string;
  availableStock: number;
  incomingQuantity: number;
  expectedStock: number;
  minimumStockLevel: number;
  stockStatus: 'In Stock' | 'Low Stock' | 'Out of Stock';
  isInStock: boolean;
  isLowStock: boolean;
  isOutOfStock: boolean;
  materialStatus: string;
  supplierLinks: SupplierMaterialLinkView[];
  preferredSupplierLink: SupplierMaterialLinkView | null;
  suggestedPurchaseQuantity: number;
  purchaseSuggestion: PurchaseSuggestion | null;
};

export type ProductionMaterialRequirementSummary = {
  materialItemId: number;
  materialName: string;
  materialSku: string;
  materialCategory: string;
  materialUnit: string;
  quantityNeeded: number;
  availableStock: number;
  incomingQuantity: number;
  expectedStock: number;
  minimumStockLevel: number;
  stockStatus: 'In Stock' | 'Low Stock' | 'Out of Stock';
  isInStock: boolean;
  isLowStock: boolean;
  isOutOfStock: boolean;
  isEnoughStock: boolean;
  shortageQuantity: number;
  shortageCoveredByIncomingQuantity: number;
  remainingShortageAfterIncoming: number;
  isShortageCoveredByIncoming: boolean;
  supplierLinks: SupplierMaterialLinkView[];
  preferredSupplierLink: SupplierMaterialLinkView | null;
  suggestedPurchaseQuantity: number;
  purchaseSuggestion: PurchaseSuggestion | null;
  deductedQuantity?: number;
  hasBeenDeducted?: boolean;
};

@Injectable()
export class MaterialRequirementsService {
  constructor(
    @InjectModel(MaterialRequirement.name)
    private readonly requirementModel: Model<MaterialRequirementDocument>,
    @InjectModel(Product.name)
    private readonly itemModel: Model<Product>,
    private readonly purchaseOrderPlanningService: PurchaseOrderPlanningService,
    private readonly countersService: CountersService,
    private readonly stockLocationsService: StockLocationsService,
  ) {}

  private ensureCanViewRequirements(role: string): void {
    if (!hasRole(role, CUSTOMER_ITEM_ORDER_ROLES)) {
      throw new ForbiddenException(
        'You do not have permission to view required materials.',
      );
    }
  }

  private ensureCanManageRequirements(role: string): void {
    if (!hasRole(role, MANAGEMENT_ROLES)) {
      throw new ForbiddenException(
        'You do not have permission to manage required materials.',
      );
    }
  }

  private async getItemOrThrow(
    itemId: number,
    itemType: 'Product' | 'Material',
    label: string,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<Product> {
    if (!Number.isInteger(itemId) || itemId < 1) {
      throw new BadRequestException(`Invalid ${label.toLowerCase()} item.`);
    }

    const item = await this.itemModel.findOne({ id: itemId, companyId }).lean();

    if (!item) {
      throw new NotFoundException(`${label} was not found.`);
    }

    if (item.itemType !== itemType) {
      throw new BadRequestException(
        `${label} must be an item marked as ${itemType}.`,
      );
    }

    return item;
  }

  private roundQuantity(value: number): number {
    return Math.round(value * 10000) / 10000;
  }

  private async ensureNoDuplicateRequirement(
    productItemId: number,
    materialItemId: number,
    companyId = DEFAULT_COMPANY_ID,
    currentRequirementId?: number,
  ): Promise<void> {
    const duplicateRequirement = await this.requirementModel
      .findOne({
        productItemId,
        materialItemId,
        companyId,
        ...(currentRequirementId ? { id: { $ne: currentRequirementId } } : {}),
      })
      .lean();

    if (duplicateRequirement) {
      throw new ConflictException(
        'This material is already listed for this product.',
      );
    }
  }

  private async enrichRequirements(
    requirements: MaterialRequirement[],
  ): Promise<MaterialRequirementView[]> {
    const companyId = requirements[0]?.companyId ?? DEFAULT_COMPANY_ID;
    const materialIds = Array.from(
      new Set(requirements.map((requirement) => requirement.materialItemId)),
    );
    const productIds = Array.from(
      new Set(requirements.map((requirement) => requirement.productItemId)),
    );
    const materials = await this.itemModel
      .find({ companyId, id: { $in: materialIds } })
      .lean();
    const products = await this.itemModel
      .find({ companyId, id: { $in: productIds } })
      .lean();
    const materialById = new Map(
      materials.map((material) => [material.id, material]),
    );
    const productById = new Map(
      products.map((product) => [product.id, product]),
    );
    const incomingByMaterialId =
      await this.purchaseOrderPlanningService.getIncomingSummaryByMaterialIds(
        materialIds,
        companyId,
      );
    const suggestionsByMaterialId =
      await this.purchaseOrderPlanningService.getPurchaseSuggestionsForMaterialIds(
        materialIds,
        companyId,
      );

    return requirements.map((requirement) => {
      const material = materialById.get(requirement.materialItemId);
      const product = productById.get(requirement.productItemId);
      const incomingQuantity =
        incomingByMaterialId.get(requirement.materialItemId)
          ?.incomingQuantity ?? 0;
      const stockSnapshot = getItemStockSnapshot(
        material?.stock ?? 0,
        material?.minimumStockLevel,
      );
      const purchaseSuggestion = suggestionsByMaterialId.get(
        requirement.materialItemId,
      );

      return {
        id: requirement.id,
        productItemId: requirement.productItemId,
        materialItemId: requirement.materialItemId,
        quantityPerUnit: requirement.quantityPerUnit,
        productUnit: product?.unit ?? 'pcs',
        materialUnit: material?.unit ?? 'pcs',
        materialName:
          material?.name ?? `Material #${requirement.materialItemId}`,
        materialSku: material?.sku ?? '-',
        materialCategory: material?.category ?? '-',
        availableStock: material?.stock ?? 0,
        incomingQuantity,
        expectedStock: this.roundQuantity(
          (material?.stock ?? 0) + incomingQuantity,
        ),
        minimumStockLevel: stockSnapshot.minimumStockLevel,
        stockStatus: stockSnapshot.stockStatus,
        isInStock: stockSnapshot.isInStock,
        isLowStock: stockSnapshot.isLowStock,
        isOutOfStock: stockSnapshot.isOutOfStock,
        materialStatus: material?.status ?? 'Unavailable',
        supplierLinks: purchaseSuggestion?.supplierOptions ?? [],
        preferredSupplierLink: purchaseSuggestion?.preferredSupplier ?? null,
        suggestedPurchaseQuantity: purchaseSuggestion?.suggestedQuantity ?? 0,
        purchaseSuggestion: purchaseSuggestion ?? null,
      };
    });
  }

  async findAllForProduct(productItemId: number, currentUser: User) {
    this.ensureCanViewRequirements(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    await this.getItemOrThrow(productItemId, 'Product', 'Product', companyId);

    const requirements = await this.requirementModel
      .find({ productItemId, companyId })
      .sort({ id: 1 })
      .lean();

    return this.enrichRequirements(requirements);
  }

  async create(
    productItemId: number,
    createRequirementDto: CreateMaterialRequirementDto,
    currentUser: User,
  ) {
    this.ensureCanManageRequirements(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    await this.getItemOrThrow(productItemId, 'Product', 'Product', companyId);

    if (productItemId === createRequirementDto.materialItemId) {
      throw new BadRequestException(
        'A product cannot use itself as a required material.',
      );
    }

    const material = await this.getItemOrThrow(
      createRequirementDto.materialItemId,
      'Material',
      'Material',
      companyId,
    );
    const quantityPerUnit = Number(createRequirementDto.quantityPerUnit);

    if (!isValidQuantityForUnit(quantityPerUnit, material.unit)) {
      throw new BadRequestException(
        getQuantityValidationMessage(material.unit),
      );
    }
    await this.ensureNoDuplicateRequirement(
      productItemId,
      createRequirementDto.materialItemId,
      companyId,
    );

    const lastRequirement = await this.requirementModel
      .findOne()
      .sort({ id: -1 })
      .lean();
    const nextId = await this.countersService.next(
      'materialRequirements',
      lastRequirement?.id ?? 0,
    );

    try {
      const requirement = new this.requirementModel({
        id: nextId,
        companyId,
        productItemId,
        materialItemId: createRequirementDto.materialItemId,
        quantityPerUnit: roundQuantityForUnit(quantityPerUnit, material.unit),
      });
      const savedRequirement = await requirement.save();
      const [enrichedRequirement] = await this.enrichRequirements([
        savedRequirement,
      ]);

      return enrichedRequirement;
    } catch (error: unknown) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException(
          'This material is already listed for this product.',
        );
      }

      throw error;
    }
  }

  async update(
    productItemId: number,
    requirementId: number,
    updateRequirementDto: CreateMaterialRequirementDto,
    currentUser: User,
  ) {
    this.ensureCanManageRequirements(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    await this.getItemOrThrow(productItemId, 'Product', 'Product', companyId);

    const requirement = await this.requirementModel.findOne({
      id: requirementId,
      productItemId,
      companyId,
    });

    if (!requirement) {
      throw new NotFoundException('Required material was not found.');
    }

    if (productItemId === updateRequirementDto.materialItemId) {
      throw new BadRequestException(
        'A product cannot use itself as a required material.',
      );
    }

    const material = await this.getItemOrThrow(
      updateRequirementDto.materialItemId,
      'Material',
      'Material',
      companyId,
    );
    const quantityPerUnit = Number(updateRequirementDto.quantityPerUnit);

    if (!isValidQuantityForUnit(quantityPerUnit, material.unit)) {
      throw new BadRequestException(
        getQuantityValidationMessage(material.unit),
      );
    }
    await this.ensureNoDuplicateRequirement(
      productItemId,
      updateRequirementDto.materialItemId,
      companyId,
      requirement.id,
    );

    requirement.materialItemId = updateRequirementDto.materialItemId;
    requirement.quantityPerUnit = roundQuantityForUnit(
      quantityPerUnit,
      material.unit,
    );

    try {
      const savedRequirement = await requirement.save();
      const [enrichedRequirement] = await this.enrichRequirements([
        savedRequirement,
      ]);

      return enrichedRequirement;
    } catch (error: unknown) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException(
          'This material is already listed for this product.',
        );
      }

      throw error;
    }
  }

  async remove(
    productItemId: number,
    requirementId: number,
    currentUser: User,
  ) {
    this.ensureCanManageRequirements(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    await this.getItemOrThrow(productItemId, 'Product', 'Product', companyId);

    const deletedRequirement = await this.requirementModel.findOneAndDelete({
      id: requirementId,
      productItemId,
      companyId,
    });

    if (!deletedRequirement) {
      throw new NotFoundException('Required material was not found.');
    }

    return {
      message: 'Required material removed successfully.',
    };
  }

  async calculateForOrderItems(
    orderItems: OrderMaterialSourceItem[],
    companyId = DEFAULT_COMPANY_ID,
    sourceLocationId?: number | null,
  ): Promise<ProductionMaterialRequirementSummary[]> {
    const productIds = Array.from(
      new Set(orderItems.map((item) => item.productId)),
    );

    if (productIds.length === 0) {
      return [];
    }

    const requirements = await this.requirementModel
      .find({ companyId, productItemId: { $in: productIds } })
      .lean();

    if (requirements.length === 0) {
      return [];
    }

    const requirementsByProductId = new Map<number, MaterialRequirement[]>();

    for (const requirement of requirements) {
      const productRequirements =
        requirementsByProductId.get(requirement.productItemId) ?? [];
      productRequirements.push(requirement);
      requirementsByProductId.set(
        requirement.productItemId,
        productRequirements,
      );
    }

    const totalsByMaterialId = new Map<number, number>();

    for (const orderItem of orderItems) {
      const productRequirements =
        requirementsByProductId.get(orderItem.productId) ?? [];

      for (const requirement of productRequirements) {
        const currentTotal =
          totalsByMaterialId.get(requirement.materialItemId) ?? 0;
        totalsByMaterialId.set(
          requirement.materialItemId,
          currentTotal + requirement.quantityPerUnit * orderItem.quantity,
        );
      }
    }

    const materialIds = Array.from(totalsByMaterialId.keys());
    const materials = await this.itemModel
      .find({ companyId, id: { $in: materialIds } })
      .lean();
    const materialById = new Map(
      materials.map((material) => [material.id, material]),
    );
    const incomingByMaterialId =
      await this.purchaseOrderPlanningService.getIncomingSummaryByMaterialIds(
        materialIds,
        companyId,
      );
    const shortageByMaterialId = new Map<number, number>();

    for (const [
      materialItemId,
      quantityNeeded,
    ] of totalsByMaterialId.entries()) {
      const material = materialById.get(materialItemId);
      const locationStock =
        material == null
          ? null
          : await this.stockLocationsService.getAvailableQuantity(
              companyId,
              material.id,
              sourceLocationId,
            );
      const availableStock = locationStock?.quantity ?? material?.stock ?? 0;
      shortageByMaterialId.set(
        materialItemId,
        this.roundQuantity(Math.max(quantityNeeded - availableStock, 0)),
      );
    }

    const suggestionsByMaterialId =
      await this.purchaseOrderPlanningService.getPurchaseSuggestionsForMaterialIds(
        materialIds,
        companyId,
        shortageByMaterialId,
      );

    const summaries = await Promise.all(
      materialIds.map(async (materialItemId) => {
        const material = materialById.get(materialItemId);
        const quantityNeeded = this.roundQuantity(
          totalsByMaterialId.get(materialItemId) ?? 0,
        );
        const locationStock =
          material == null
            ? null
            : await this.stockLocationsService.getAvailableQuantity(
                companyId,
                material.id,
                sourceLocationId,
              );
        const availableStock = locationStock?.quantity ?? material?.stock ?? 0;
        const incomingQuantity =
          incomingByMaterialId.get(materialItemId)?.incomingQuantity ?? 0;
        const stockSnapshot = getItemStockSnapshot(
          availableStock,
          material?.minimumStockLevel,
        );
        const shortageQuantity = this.roundQuantity(
          Math.max(quantityNeeded - availableStock, 0),
        );
        const shortageCoveredByIncomingQuantity = this.roundQuantity(
          Math.min(shortageQuantity, incomingQuantity),
        );
        const remainingShortageAfterIncoming = this.roundQuantity(
          Math.max(shortageQuantity - incomingQuantity, 0),
        );
        const purchaseSuggestion = suggestionsByMaterialId.get(materialItemId);

        return {
          materialItemId,
          materialName: material?.name ?? `Material #${materialItemId}`,
          materialSku: material?.sku ?? '-',
          materialCategory: material?.category ?? '-',
          materialUnit: material?.unit ?? 'pcs',
          quantityNeeded,
          availableStock,
          incomingQuantity,
          expectedStock: this.roundQuantity(availableStock + incomingQuantity),
          minimumStockLevel: stockSnapshot.minimumStockLevel,
          stockStatus: stockSnapshot.stockStatus,
          isInStock: stockSnapshot.isInStock,
          isLowStock: stockSnapshot.isLowStock,
          isOutOfStock: stockSnapshot.isOutOfStock,
          isEnoughStock: shortageQuantity === 0,
          shortageQuantity,
          shortageCoveredByIncomingQuantity,
          remainingShortageAfterIncoming,
          isShortageCoveredByIncoming:
            shortageQuantity > 0 && remainingShortageAfterIncoming === 0,
          supplierLinks: purchaseSuggestion?.supplierOptions ?? [],
          preferredSupplierLink: purchaseSuggestion?.preferredSupplier ?? null,
          suggestedPurchaseQuantity: purchaseSuggestion?.suggestedQuantity ?? 0,
          purchaseSuggestion: purchaseSuggestion ?? null,
        };
      }),
    );

    return summaries.sort((a, b) =>
      a.materialName.localeCompare(b.materialName),
    );
  }

  private isDuplicateKeyError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: unknown }).code === 11000
    );
  }
}
