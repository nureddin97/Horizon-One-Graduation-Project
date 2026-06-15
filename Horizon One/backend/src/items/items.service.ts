import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateItemDto } from './dto/create-item.dto';
import { Product } from '../products/schemas/product.schema';
import { Order } from '../orders/schemas/order.schema';
import { User } from '../users/schemas/user.schema';
import { MaterialRequirement } from '../material-requirements/schemas/material-requirement.schema';
import { InventoryMovementsService } from '../inventory-movements/inventory-movements.service';
import { ActivityLogService } from '../activity-log/activity-log.service';
import {
  PurchaseOrderPlanningService,
  PurchaseSuggestion,
} from '../purchase-orders/purchase-order-planning.service';
import {
  DEFAULT_MINIMUM_STOCK_LEVEL,
  getInventoryRecordStatus,
  getItemStockSnapshot,
  normalizeMinimumStockLevel,
  roundInventoryQuantity,
} from './item-stock.utils';
import {
  DEFAULT_ITEM_UNIT,
  ITEM_UNIT_OPTIONS,
  normalizeItemUnit,
} from './item-unit.utils';
import { CountersService } from '../counters/counters.service';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import {
  DEFAULT_CURRENCY,
  normalizeCurrency,
} from '../currency/currency.constants';
import { PriceHistoryService } from '../price-history/price-history.service';
import {
  StockLocationBalanceView,
  StockLocationsService,
} from '../stock-locations/stock-locations.service';
import {
  CUSTOMER_ITEM_ORDER_ROLES,
  MANAGEMENT_ROLES,
  hasRole,
} from '../auth/role.constants';
import {
  assertCanEditModule,
  assertCanViewModule,
} from '../accessibility/accessibility.util';

export type ItemTypeFilter = 'All' | 'Product' | 'Material';

@Injectable()
export class ItemsService implements OnModuleInit {
  constructor(
    @InjectModel(Product.name)
    private readonly itemModel: Model<Product>,
    @InjectModel(Order.name)
    private readonly orderModel: Model<Order>,
    @InjectModel(MaterialRequirement.name)
    private readonly materialRequirementModel: Model<MaterialRequirement>,
    private readonly inventoryMovementsService: InventoryMovementsService,
    private readonly activityLogService: ActivityLogService,
    private readonly purchaseOrderPlanningService: PurchaseOrderPlanningService,
    private readonly countersService: CountersService,
    private readonly priceHistoryService: PriceHistoryService,
    private readonly stockLocationsService: StockLocationsService,
  ) {}

  async onModuleInit() {
    await this.itemModel.updateMany(
      {
        $or: [
          { itemType: { $exists: false } },
          { itemType: null },
          { itemType: '' },
        ],
      },
      { $set: { itemType: 'Product' } },
    );

    await this.itemModel.updateMany(
      { description: { $exists: false } },
      { $set: { description: '' } },
    );

    await this.itemModel.updateMany(
      { imageUrl: { $exists: false } },
      { $set: { imageUrl: '' } },
    );

    await this.itemModel.updateMany(
      {
        $or: [
          { minimumStockLevel: { $exists: false } },
          { minimumStockLevel: null },
        ],
      },
      { $set: { minimumStockLevel: DEFAULT_MINIMUM_STOCK_LEVEL } },
    );

    await this.itemModel.updateMany(
      {
        $or: [
          { unit: { $exists: false } },
          { unit: null },
          { unit: '' },
          { unit: { $nin: ITEM_UNIT_OPTIONS } },
        ],
      },
      { $set: { unit: DEFAULT_ITEM_UNIT } },
    );

    await this.itemModel.updateMany(
      {
        $or: [
          { priceCurrency: { $exists: false } },
          { priceCurrency: null },
          { priceCurrency: '' },
        ],
      },
      { $set: { priceCurrency: DEFAULT_CURRENCY } },
    );

    const count = await this.itemModel.countDocuments();

    if (count === 0) {
      await this.itemModel.insertMany([
        {
          id: 1,
          companyId: DEFAULT_COMPANY_ID,
          name: 'Office Chair',
          description: 'Finished item for customer orders.',
          itemType: 'Product',
          sku: 'PRD-001',
          category: 'Furniture',
          unit: 'pcs',
          price: 2500,
          priceCurrency: DEFAULT_CURRENCY,
          stock: 12,
          minimumStockLevel: 5,
          status: 'Active',
        },
        {
          id: 2,
          companyId: DEFAULT_COMPANY_ID,
          name: 'Desk Lamp',
          description: 'Finished item for customer orders.',
          itemType: 'Product',
          sku: 'PRD-002',
          category: 'Lighting',
          unit: 'pcs',
          price: 850,
          priceCurrency: DEFAULT_CURRENCY,
          stock: 30,
          minimumStockLevel: 8,
          status: 'Active',
        },
        {
          id: 3,
          companyId: DEFAULT_COMPANY_ID,
          name: 'Monitor Stand',
          description: 'Finished item for customer orders.',
          itemType: 'Product',
          sku: 'PRD-003',
          category: 'Accessories',
          unit: 'pcs',
          price: 600,
          priceCurrency: DEFAULT_CURRENCY,
          stock: 0,
          minimumStockLevel: 4,
          status: 'Out of Stock',
        },
        {
          id: 4,
          companyId: DEFAULT_COMPANY_ID,
          name: 'Wood Board',
          description: 'Material kept for production use.',
          itemType: 'Material',
          sku: 'MAT-001',
          category: 'Raw Materials',
          unit: 'pcs',
          price: 0,
          priceCurrency: DEFAULT_CURRENCY,
          stock: 80,
          minimumStockLevel: 20,
          status: 'Active',
        },
      ]);
    }

    const items = await this.itemModel.find().lean();
    await this.priceHistoryService.ensureInitialPriceHistoryForItems(
      items.map((item) => ({
        companyId: item.companyId ?? DEFAULT_COMPANY_ID,
        itemId: item.id,
        itemName: item.name,
        itemType: item.itemType,
        price: Number(item.price ?? 0),
        currency: item.priceCurrency ?? DEFAULT_CURRENCY,
      })),
    );
  }

  private ensureCanAccessItems(role: string): void {
    if (!hasRole(role, [...CUSTOMER_ITEM_ORDER_ROLES, 'Worker'])) {
      throw new ForbiddenException('You do not have permission to view items.');
    }
  }

  private ensureCanManageItems(role: string): void {
    if (!hasRole(role, MANAGEMENT_ROLES)) {
      throw new ForbiddenException(
        'You do not have permission to manage items.',
      );
    }
  }

  private enrichItem<T extends Product | Record<string, any>>(
    item: T,
    incomingQuantity = 0,
    openPurchaseOrders: Array<Record<string, any>> = [],
    purchaseSuggestion?: PurchaseSuggestion,
    locationBalances: StockLocationBalanceView[] = [],
  ) {
    const stockSnapshot = getItemStockSnapshot(
      Number(item.stock ?? 0),
      item.minimumStockLevel,
    );
    const normalizedIncomingQuantity = roundInventoryQuantity(incomingQuantity);
    const expectedStock = roundInventoryQuantity(
      Number(item.stock ?? 0) + normalizedIncomingQuantity,
    );

    return {
      ...item,
      unit: normalizeItemUnit(item.unit),
      incomingStock: normalizedIncomingQuantity,
      expectedStock,
      incomingPurchaseOrderCount: openPurchaseOrders.length,
      openPurchaseOrders,
      supplierLinks: purchaseSuggestion?.supplierOptions ?? [],
      preferredSupplierLink: purchaseSuggestion?.preferredSupplier ?? null,
      suggestedPurchaseQuantity: purchaseSuggestion?.suggestedQuantity ?? 0,
      purchaseSuggestion: purchaseSuggestion ?? null,
      locationBalances,
      ...stockSnapshot,
      status: getInventoryRecordStatus(Number(item.stock ?? 0)),
    };
  }

  async findAll(
    currentUser: User,
    itemType: ItemTypeFilter = 'All',
    search = '',
  ) {
    assertCanViewModule(currentUser, 'items');
    this.ensureCanAccessItems(currentUser.role);

    const query: Record<string, unknown> = {
      companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
    };
    const trimmedSearch = search.trim();

    if (itemType !== 'All') {
      query.itemType = itemType;
    }

    if (trimmedSearch) {
      query.$or = [
        { name: { $regex: trimmedSearch, $options: 'i' } },
        { sku: { $regex: trimmedSearch, $options: 'i' } },
        { category: { $regex: trimmedSearch, $options: 'i' } },
        { status: { $regex: trimmedSearch, $options: 'i' } },
        { itemType: { $regex: trimmedSearch, $options: 'i' } },
      ];
    }

    const items = await this.itemModel.find(query).sort({ id: 1 }).lean();
    const materialIds = items
      .filter((item) => item.itemType === 'Material')
      .map((item) => item.id);
    const incomingByMaterialId =
      await this.purchaseOrderPlanningService.getIncomingSummaryByMaterialIds(
        materialIds,
        currentUser.companyId ?? DEFAULT_COMPANY_ID,
      );
    const suggestionsByMaterialId = ['Admin', 'Manager'].includes(
      currentUser.role,
    )
      ? await this.purchaseOrderPlanningService.getPurchaseSuggestionsForMaterialIds(
          materialIds,
          currentUser.companyId ?? DEFAULT_COMPANY_ID,
        )
      : new Map<number, PurchaseSuggestion>();
    const balancesByItemId =
      await this.stockLocationsService.getBalancesByItemIds(
        currentUser.companyId ?? DEFAULT_COMPANY_ID,
        items.map((item) => item.id),
      );

    return items.map((item) => {
      const incomingSummary = incomingByMaterialId.get(item.id);
      const purchaseSuggestion = suggestionsByMaterialId.get(item.id);

      return this.enrichItem(
        item,
        incomingSummary?.incomingQuantity ?? 0,
        incomingSummary?.openPurchaseOrders ?? [],
        purchaseSuggestion,
        balancesByItemId.get(item.id) ?? [],
      );
    });
  }

  async findLookup(currentUser: User) {
    const items = await this.itemModel
      .find({ companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID })
      .sort({ itemType: 1, name: 1, id: 1 })
      .select({
        id: 1,
        companyId: 1,
        name: 1,
        sku: 1,
        itemType: 1,
        unit: 1,
        stock: 1,
        minimumStockLevel: 1,
        status: 1,
      })
      .lean();
    const balancesByItemId =
      await this.stockLocationsService.getBalancesByItemIds(
        currentUser.companyId ?? DEFAULT_COMPANY_ID,
        items.map((item) => item.id),
      );

    return items.map((item) =>
      this.enrichItem(item, 0, [], undefined, balancesByItemId.get(item.id) ?? []),
    );
  }

  async create(createItemDto: CreateItemDto, currentUser: User) {
    assertCanEditModule(currentUser, 'items');
    this.ensureCanManageItems(currentUser.role);
    this.ensureProductFieldsAreReady(createItemDto);

    const lastItem = await this.itemModel.findOne().sort({ id: -1 }).lean();
    const nextId = await this.countersService.next(
      'products',
      lastItem?.id ?? 0,
    );
    const newItem = new this.itemModel({
      id: nextId,
      companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
      ...this.buildItemData(createItemDto),
    });

    const savedItem = await newItem.save();
    await this.stockLocationsService.adjustStockBalance({
      companyId: savedItem.companyId ?? DEFAULT_COMPANY_ID,
      itemId: savedItem.id,
      quantityChange: savedItem.stock,
    });

    await this.priceHistoryService.recordItemPriceChange({
      companyId: savedItem.companyId ?? DEFAULT_COMPANY_ID,
      itemId: savedItem.id,
      itemName: savedItem.name,
      itemType: savedItem.itemType,
      price: savedItem.price,
      currency: savedItem.priceCurrency,
      reason: createItemDto.priceChangeReason || 'Initial price',
      createdByUserId: currentUser.id,
      createdByName: currentUser.name,
    });

    return this.enrichItem(
      savedItem.toObject(),
      0,
      [],
      undefined,
      await this.stockLocationsService.getItemLocationBalances(
        savedItem.companyId ?? DEFAULT_COMPANY_ID,
        savedItem.id,
      ),
    );
  }

  async update(id: number, updateItemDto: CreateItemDto, currentUser: User) {
    assertCanEditModule(currentUser, 'items');
    this.ensureCanManageItems(currentUser.role);
    this.ensureProductFieldsAreReady(updateItemDto);

    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const existingItem = await this.itemModel.findOne({ id, companyId }).lean();

    if (!existingItem) {
      throw new NotFoundException('Item not found.');
    }

    const updatedItem = await this.itemModel.findOneAndUpdate(
      { id, companyId },
      this.buildItemData(updateItemDto),
      { returnDocument: 'after', runValidators: true },
    );

    if (!updatedItem) {
      throw new NotFoundException('Item not found.');
    }

    const quantityChange = updatedItem.stock - existingItem.stock;
    const previousMinimumStockLevel = normalizeMinimumStockLevel(
      existingItem.minimumStockLevel,
    );
    const nextMinimumStockLevel = normalizeMinimumStockLevel(
      updatedItem.minimumStockLevel,
    );

    if (quantityChange !== 0) {
      const balanceChange = await this.stockLocationsService.adjustStockBalance(
        {
          companyId,
          itemId: updatedItem.id,
          quantityChange,
        },
      );
      await this.inventoryMovementsService.createMovement({
        itemId: updatedItem.id,
        itemName: updatedItem.name,
        itemType: updatedItem.itemType as 'Product' | 'Material',
        movementType:
          quantityChange > 0 ? 'Manual Increase' : 'Manual Decrease',
        quantityChange,
        stockBefore: balanceChange.locationStockBefore,
        stockAfter: balanceChange.locationStockAfter,
        locationId: balanceChange.location.id,
        locationName: balanceChange.location.name,
        reason:
          quantityChange > 0 ? 'Increased manually' : 'Decreased manually',
        message: 'Stock changed while item details were updated.',
        relatedEntityType: 'item',
        relatedEntityId: updatedItem.id,
        actorUserId: currentUser.id,
        actorName: currentUser.name,
      });
    }

    if (previousMinimumStockLevel !== nextMinimumStockLevel) {
      try {
        await this.activityLogService.createActivity({
          actorUserId: currentUser.id,
          actorName: currentUser.name,
          actionType: 'item.minimumStockLevelUpdated',
          title: 'Minimum stock level updated',
          message: `${updatedItem.name} minimum stock level changed from ${previousMinimumStockLevel} to ${nextMinimumStockLevel}.`,
          entityType: 'item',
          entityId: updatedItem.id,
          metadata: {
            entityLabel: updatedItem.name,
            previousMinimumStockLevel,
            minimumStockLevel: nextMinimumStockLevel,
          },
        });
      } catch {
        // Item updates should stay saved even if activity logging fails.
      }
    }

    const previousPrice = Number(existingItem.price ?? 0);
    const nextPrice = Number(updatedItem.price ?? 0);
    const priceTypeChanged = existingItem.itemType !== updatedItem.itemType;
    const priceCurrencyChanged =
      normalizeCurrency(existingItem.priceCurrency, DEFAULT_CURRENCY) !==
      normalizeCurrency(updatedItem.priceCurrency, DEFAULT_CURRENCY);

    if (previousPrice !== nextPrice || priceTypeChanged || priceCurrencyChanged) {
      await this.priceHistoryService.recordItemPriceChange({
        companyId,
        itemId: updatedItem.id,
        itemName: updatedItem.name,
        itemType: updatedItem.itemType,
        price: nextPrice,
        currency: updatedItem.priceCurrency,
        reason: updateItemDto.priceChangeReason,
        createdByUserId: currentUser.id,
        createdByName: currentUser.name,
      });

      try {
        await this.activityLogService.createActivity({
          actorUserId: currentUser.id,
          actorName: currentUser.name,
          actionType: 'item.priceChanged',
          title: 'Price changed',
          message: `${updatedItem.name} price changed from ${previousPrice} to ${nextPrice}.`,
          entityType: 'item',
          entityId: updatedItem.id,
          metadata: {
            entityLabel: updatedItem.name,
            previousPrice,
            price: nextPrice,
            currency: updatedItem.priceCurrency,
            priceType:
              updatedItem.itemType === 'Material'
                ? 'Purchase Price'
                : 'Selling Price',
          },
        });
      } catch {
        // Item updates should stay saved even if activity logging fails.
      }
    }

    return this.enrichItem(
      updatedItem.toObject(),
      0,
      [],
      undefined,
      await this.stockLocationsService.getItemLocationBalances(
        companyId,
        updatedItem.id,
      ),
    );
  }

  async getPriceHistory(id: number, currentUser: User, limit = 25) {
    assertCanViewModule(currentUser, 'items');
    this.ensureCanAccessItems(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const item = await this.itemModel.findOne({ id, companyId }).lean();

    if (!item) {
      throw new NotFoundException('Item not found.');
    }

    return this.priceHistoryService.findForItem(id, companyId, limit);
  }

  async remove(id: number, currentUser: User) {
    assertCanEditModule(currentUser, 'items');
    this.ensureCanManageItems(currentUser.role);

    const orderUsingItem = await this.orderModel
      .findOne({
        companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        'items.productId': id,
      })
      .lean();

    if (orderUsingItem) {
      throw new ConflictException(
        'This item cannot be deleted because it is used in existing orders.',
      );
    }

    const requirementUsingItem =
      await this.materialRequirementModel.countDocuments({
        companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        $or: [{ productItemId: id }, { materialItemId: id }],
      });

    if (requirementUsingItem > 0) {
      throw new ConflictException(
        'This item cannot be deleted because it is used in required materials.',
      );
    }

    const deletedItem = await this.itemModel.findOneAndDelete({
      id,
      companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
    });

    if (!deletedItem) {
      throw new NotFoundException('Item not found.');
    }

    return {
      message: 'Item deleted successfully.',
    };
  }

  private ensureProductFieldsAreReady(item: CreateItemDto): void {
    if (item.itemType === 'Product' && item.price == null) {
      throw new BadRequestException('Price is required for products.');
    }
  }

  private buildItemData(item: CreateItemDto) {
    const stock = Number(item.stock);

    return {
      name: item.name.trim(),
      description: item.description?.trim() ?? '',
      itemType: item.itemType,
      sku: item.sku.trim(),
      category: item.category.trim(),
      unit: normalizeItemUnit(item.unit),
      price: Number(item.price ?? 0),
      priceCurrency: normalizeCurrency(item.priceCurrency, DEFAULT_CURRENCY),
      stock,
      minimumStockLevel: normalizeMinimumStockLevel(item.minimumStockLevel),
      status: getInventoryRecordStatus(stock),
    };
  }
}
