import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product } from '../products/schemas/product.schema';
import { User } from '../users/schemas/user.schema';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  InventoryMovement,
  InventoryMovementDocument,
  InventoryMovementItemType,
  InventoryMovementType,
  InventoryRelatedEntityType,
} from './schemas/inventory-movement.schema';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import {
  getInventoryRecordStatus,
  getItemStockSnapshot,
} from '../items/item-stock.utils';
import {
  DEFAULT_ITEM_UNIT,
  getQuantityValidationMessage,
  isValidQuantityForUnit,
  normalizeItemUnit,
  roundQuantityForUnit,
} from '../items/item-unit.utils';
import { CountersService } from '../counters/counters.service';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import { StockLocationsService } from '../stock-locations/stock-locations.service';
import {
  assertCanEditModule,
  assertCanViewModule,
} from '../accessibility/accessibility.util';

export type CreateInventoryMovementInput = {
  itemId: number;
  itemName: string;
  itemType: InventoryMovementItemType;
  itemUnit?: string;
  movementType: InventoryMovementType;
  quantityChange: number;
  stockBefore: number;
  stockAfter: number;
  locationId?: number | null;
  locationName?: string | null;
  fromLocationId?: number | null;
  fromLocationName?: string | null;
  toLocationId?: number | null;
  toLocationName?: string | null;
  reason: string;
  message?: string;
  relatedEntityType?: InventoryRelatedEntityType | null;
  relatedEntityId?: number | null;
  actorUserId?: number | null;
  actorName?: string | null;
  companyId?: number;
  isReversal?: boolean;
  reversedFromMovementId?: number | null;
  reversalReason?: string | null;
};

export type InventoryMovementQuery = {
  itemType?: InventoryMovementItemType | 'All';
  movementGroup?:
    | 'All'
    | 'Manual'
    | 'Order'
    | 'Production'
    | 'Purchasing'
    | 'Returns'
    | 'Transfers';
  since?: string;
  search?: string;
  locationId?: number | 'All';
  limit?: number;
};

@Injectable()
export class InventoryMovementsService implements OnModuleInit {
  constructor(
    @InjectModel(InventoryMovement.name)
    private readonly movementModel: Model<InventoryMovementDocument>,
    @InjectModel(Product.name)
    private readonly itemModel: Model<Product>,
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    private readonly activityLogService: ActivityLogService,
    private readonly notificationsService: NotificationsService,
    private readonly countersService: CountersService,
    private readonly stockLocationsService: StockLocationsService,
  ) {}

  async onModuleInit() {
    const items = await this.itemModel.find().select({ id: 1, unit: 1 }).lean();
    const itemUnitById = new Map(
      items.map((item) => [item.id, normalizeItemUnit(item.unit)]),
    );
    const movementsToBackfill = await this.movementModel
      .find({
        $or: [
          { itemUnit: { $exists: false } },
          { itemUnit: null },
          { itemUnit: '' },
        ],
      })
      .lean();

    await Promise.all(
      movementsToBackfill.map((movement) =>
        this.movementModel.updateOne(
          { id: movement.id },
          {
            $set: {
              itemUnit:
                itemUnitById.get(movement.itemId) ??
                normalizeItemUnit(movement.itemUnit),
            },
          },
        ),
      ),
    );
  }

  private roundQuantity(value: number): number {
    return Math.round(value * 10000) / 10000;
  }

  private async getCurrentUserOrThrow(
    currentUserIdHeader: string,
  ): Promise<User> {
    const currentUserId = Number(currentUserIdHeader);

    if (!Number.isInteger(currentUserId) || currentUserId < 1) {
      throw new UnauthorizedException('No logged-in user found.');
    }

    const user = await this.userModel
      .findOne({ id: currentUserId, status: 'Active' })
      .lean();

    if (!user) {
      throw new UnauthorizedException(
        'Logged-in user was not found or is inactive.',
      );
    }

    return user;
  }

  private ensureCanViewInventory(role: string): void {
    if (!['Admin', 'Manager', 'Sales', 'Worker'].includes(role)) {
      throw new ForbiddenException(
        'You do not have permission to view stock history.',
      );
    }
  }

  private ensureCanViewItemHistory(role: string): void {
    if (!['Admin', 'Manager', 'Sales', 'Worker'].includes(role)) {
      throw new ForbiddenException(
        'You do not have permission to view stock history.',
      );
    }
  }

  private ensureCanAdjustStock(role: string): void {
    if (!['Admin', 'Manager'].includes(role)) {
      throw new ForbiddenException(
        'You do not have permission to adjust stock.',
      );
    }
  }

  private normalizeLimit(limit: number | undefined, fallback: number): number {
    const normalizedLimit = Number(limit ?? fallback);

    if (!Number.isInteger(normalizedLimit)) {
      return fallback;
    }

    return Math.min(Math.max(normalizedLimit, 1), 200);
  }

  private buildMovementQuery(query: InventoryMovementQuery) {
    const filter: Record<string, unknown> = {};

    if (query.itemType && query.itemType !== 'All') {
      filter.itemType = query.itemType;
    }

    if (query.movementGroup && query.movementGroup !== 'All') {
      const movementGroups: Record<string, InventoryMovementType[]> = {
        Manual: ['Manual Increase', 'Manual Decrease'],
        Order: ['Order Completed', 'Order Reopened', 'Customer Return'],
        Production: [
          'Production Completed',
          'Production Reopened',
          'Material Used',
          'Material Returned',
        ],
        Purchasing: ['Purchase Received', 'Purchase Receiving Reversed'],
        Returns: ['Customer Return', 'Customer Return Reversed'],
        Transfers: ['Stock Transfer Out', 'Stock Transfer In'],
      };
      const selectedMovementTypes = movementGroups[query.movementGroup];

      if (!selectedMovementTypes) {
        throw new BadRequestException('Choose a valid stock history action.');
      }

      filter.movementType = { $in: selectedMovementTypes };
    }

    if (query.since) {
      filter.createdAt = { $gte: query.since };
    }

    if (query.locationId && query.locationId !== 'All') {
      const locationId = Number(query.locationId);

      if (Number.isInteger(locationId) && locationId > 0) {
        filter.$or = [
          { locationId },
          { fromLocationId: locationId },
          { toLocationId: locationId },
        ];
      }
    }

    if (query.search?.trim()) {
      const search = query.search.trim();
      const searchFilter = [
        { itemName: { $regex: search, $options: 'i' } },
        { reason: { $regex: search, $options: 'i' } },
        { message: { $regex: search, $options: 'i' } },
        { locationName: { $regex: search, $options: 'i' } },
        { fromLocationName: { $regex: search, $options: 'i' } },
        { toLocationName: { $regex: search, $options: 'i' } },
      ];

      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchFilter }];
        delete filter.$or;
      } else {
        filter.$or = searchFilter;
      }
    }

    return filter;
  }

  async createMovement(
    input: CreateInventoryMovementInput,
  ): Promise<InventoryMovement> {
    if (this.roundQuantity(input.quantityChange) === 0) {
      throw new BadRequestException('Stock movement quantity cannot be zero.');
    }

    const actor = input.actorUserId
      ? await this.userModel
          .findOne({ id: input.actorUserId })
          .select({ companyId: 1 })
          .lean()
      : null;
    const companyId = input.companyId ?? actor?.companyId ?? DEFAULT_COMPANY_ID;
    const itemUnit = input.itemUnit?.trim()
      ? normalizeItemUnit(input.itemUnit.trim())
      : normalizeItemUnit(
          (
            await this.itemModel
              .findOne({ id: input.itemId, companyId })
              .select({ unit: 1 })
              .lean()
          )?.unit ?? DEFAULT_ITEM_UNIT,
        );

    const lastMovement = await this.movementModel
      .findOne()
      .sort({ id: -1 })
      .lean();
    const nextId = await this.countersService.next(
      'inventoryMovements',
      lastMovement?.id ?? 0,
    );

    const movement = new this.movementModel({
      id: nextId,
      companyId,
      itemId: input.itemId,
      itemName: input.itemName,
      itemType: input.itemType,
      itemUnit,
      movementType: input.movementType,
      quantityChange: this.roundQuantity(input.quantityChange),
      stockBefore: this.roundQuantity(input.stockBefore),
      stockAfter: this.roundQuantity(input.stockAfter),
      locationId: input.locationId ?? null,
      locationName: input.locationName ?? null,
      fromLocationId: input.fromLocationId ?? null,
      fromLocationName: input.fromLocationName ?? null,
      toLocationId: input.toLocationId ?? null,
      toLocationName: input.toLocationName ?? null,
      reason: input.reason.trim(),
      message: input.message?.trim() ?? '',
      relatedEntityType: input.relatedEntityType ?? null,
      relatedEntityId: input.relatedEntityId ?? null,
      actorUserId: input.actorUserId ?? null,
      actorName: input.actorName ?? null,
      isReversal: input.isReversal ?? false,
      reversedFromMovementId: input.reversedFromMovementId ?? null,
      reversalReason: input.reversalReason?.trim() ?? null,
      createdAt: new Date().toISOString(),
    });

    return movement.save();
  }

  async removeMovementsByIds(ids: number[]): Promise<void> {
    const movementIds = ids.filter((id) => Number.isInteger(id) && id > 0);

    if (movementIds.length === 0) {
      return;
    }

    await this.movementModel.deleteMany({ id: { $in: movementIds } });
  }

  async findRecent(currentUserIdHeader: string, query: InventoryMovementQuery) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanViewModule(currentUser, 'stockHistory');
    this.ensureCanViewInventory(currentUser.role);

    return this.movementModel
      .find({
        companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        ...this.buildMovementQuery(query),
      })
      .sort({ createdAt: -1, id: -1 })
      .limit(this.normalizeLimit(query.limit, 100))
      .lean();
  }

  async findForItem(
    itemId: number,
    currentUserIdHeader: string,
    limit?: number,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanViewModule(currentUser, 'items');
    this.ensureCanViewItemHistory(currentUser.role);

    if (!Number.isInteger(itemId) || itemId < 1) {
      throw new BadRequestException('Choose a valid item.');
    }

    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const item = await this.itemModel.findOne({ id: itemId, companyId }).lean();

    if (!item) {
      throw new NotFoundException('Item not found.');
    }

    return this.movementModel
      .find({ itemId, companyId })
      .sort({ createdAt: -1, id: -1 })
      .limit(this.normalizeLimit(limit, 20))
      .lean();
  }

  async adjustStock(
    itemId: number,
    adjustStockDto: AdjustStockDto,
    currentUserIdHeader: string,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'items');
    this.ensureCanAdjustStock(currentUser.role);

    if (!Number.isInteger(itemId) || itemId < 1) {
      throw new BadRequestException('Choose a valid item.');
    }

    const requestedQuantity = Number(adjustStockDto.quantity);
    const reason = adjustStockDto.reason.trim();

    if (requestedQuantity <= 0) {
      throw new BadRequestException('Quantity must be greater than 0.');
    }

    if (!reason) {
      throw new BadRequestException('Reason is required.');
    }

    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const item = await this.itemModel.findOne({ id: itemId, companyId });

    if (!item) {
      throw new NotFoundException('Item not found.');
    }

    if (!isValidQuantityForUnit(requestedQuantity, item.unit)) {
      throw new BadRequestException(getQuantityValidationMessage(item.unit));
    }

    const quantity = roundQuantityForUnit(requestedQuantity, item.unit);

    const quantityChange =
      adjustStockDto.direction === 'increase' ? quantity : -quantity;
    const balanceChange = await this.stockLocationsService.adjustStockBalance({
      companyId,
      itemId,
      locationId: adjustStockDto.locationId,
      quantityChange,
    });
    const savedItem = balanceChange.item;
    const stockBefore = balanceChange.aggregateStockBefore;
    const stockAfter = balanceChange.aggregateStockAfter;
    const movementType: InventoryMovementType =
      adjustStockDto.direction === 'increase'
        ? 'Manual Increase'
        : 'Manual Decrease';
    const title =
      adjustStockDto.direction === 'increase'
        ? 'Increased manually'
        : 'Decreased manually';
    let movement: InventoryMovement;

    try {
      movement = await this.createMovement({
        itemId: savedItem.id,
        itemName: savedItem.name,
        itemType: savedItem.itemType as InventoryMovementItemType,
        itemUnit: normalizeItemUnit(savedItem.unit),
        movementType,
        quantityChange,
        stockBefore,
        stockAfter,
        locationId: balanceChange.location.id,
        locationName: balanceChange.location.name,
        reason: title,
        message: reason,
        relatedEntityType: 'item',
        relatedEntityId: savedItem.id,
        actorUserId: currentUser.id,
        actorName: currentUser.name,
        companyId,
      });
    } catch (error) {
      await this.stockLocationsService.adjustStockBalance({
        companyId,
        itemId,
        locationId: balanceChange.location.id,
        quantityChange: -quantityChange,
      });
      throw error;
    }

    try {
      await this.activityLogService.createActivity({
        actorUserId: currentUser.id,
        actorName: currentUser.name,
        actionType:
          adjustStockDto.direction === 'increase'
            ? 'inventory.manualIncrease'
            : 'inventory.manualDecrease',
        title,
        message: `${savedItem.name} stock changed from ${stockBefore} to ${stockAfter} at ${balanceChange.location.name}. Reason: ${reason}`,
        entityType: 'item',
        entityId: savedItem.id,
        metadata: {
          entityLabel: savedItem.name,
          itemType: savedItem.itemType,
          quantityChange,
          stockBefore,
          stockAfter,
          locationId: balanceChange.location.id,
          locationName: balanceChange.location.name,
        },
      });
    } catch {
      // Stock history is the source of truth; activity should not undo a saved adjustment.
    }

    const largeAdjustmentThreshold = Math.max(10, stockBefore * 0.25);

    if (Math.abs(quantityChange) >= largeAdjustmentThreshold) {
      const managers = await this.userModel
        .find({
          companyId,
          role: { $in: ['Admin', 'Manager'] },
          status: 'Active',
        })
        .lean();

      try {
        await this.notificationsService.createForRecipients(
          managers.map((user) => user.id),
          {
            actorUserId: currentUser.id,
            title: 'Stock corrected manually',
            message: `${savedItem.name} stock was changed from ${stockBefore} to ${stockAfter}.`,
            type: 'inventory',
            relatedEntityType: 'item',
            relatedEntityId: savedItem.id,
          },
        );
      } catch {
        // Notification delivery should stay quiet if the stock correction succeeded.
      }
    }

    return {
      item: {
        ...savedItem,
        ...getItemStockSnapshot(stockAfter, savedItem.minimumStockLevel),
        stock: stockAfter,
        status: getInventoryRecordStatus(stockAfter),
      },
      movement,
      message: 'Stock updated successfully.',
    };
  }
}
