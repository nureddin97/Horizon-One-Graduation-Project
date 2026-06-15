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
} from '../inventory-movements/schemas/inventory-movement.schema';
import { CountersService } from '../counters/counters.service';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import { getInventoryRecordStatus } from '../items/item-stock.utils';
import {
  getQuantityValidationMessage,
  isValidQuantityForUnit,
  normalizeItemUnit,
  roundQuantityForUnit,
} from '../items/item-unit.utils';
import { CreateStockLocationDto } from './dto/create-stock-location.dto';
import { CreateStockTransferDto } from './dto/create-stock-transfer.dto';
import { ReverseStockTransferDto } from './dto/reverse-stock-transfer.dto';
import {
  StockBalance,
  StockBalanceDocument,
} from './schemas/stock-balance.schema';
import {
  StockLocation,
  StockLocationDocument,
} from './schemas/stock-location.schema';
import {
  StockTransfer,
  StockTransferDocument,
} from './schemas/stock-transfer.schema';
import {
  assertCanEditModule,
  assertCanViewModule,
} from '../accessibility/accessibility.util';

export type StockLocationBalanceView = {
  locationId: number;
  locationName: string;
  locationCode?: string;
  quantity: number;
  isDefault: boolean;
  status: string;
};

export type StockBalanceChangeResult = {
  item: Product;
  location: StockLocation;
  aggregateStockBefore: number;
  aggregateStockAfter: number;
  locationStockBefore: number;
  locationStockAfter: number;
};

@Injectable()
export class StockLocationsService implements OnModuleInit {
  constructor(
    @InjectModel(StockLocation.name)
    private readonly locationModel: Model<StockLocationDocument>,
    @InjectModel(StockBalance.name)
    private readonly balanceModel: Model<StockBalanceDocument>,
    @InjectModel(StockTransfer.name)
    private readonly transferModel: Model<StockTransferDocument>,
    @InjectModel(Product.name)
    private readonly itemModel: Model<Product>,
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    @InjectModel(InventoryMovement.name)
    private readonly movementModel: Model<InventoryMovementDocument>,
    private readonly countersService: CountersService,
    private readonly activityLogService: ActivityLogService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.ensureDefaultLocationsAndBalances();
  }

  private round(value: number): number {
    return Math.round(value * 10000) / 10000;
  }

  private ensureManager(role: string): void {
    if (!['Admin', 'Manager'].includes(role)) {
      throw new ForbiddenException(
        'You do not have permission to manage stock locations.',
      );
    }
  }

  private ensureCanView(role: string): void {
    if (!['Admin', 'Manager', 'Sales', 'Worker'].includes(role)) {
      throw new ForbiddenException(
        'You do not have permission to view stock locations.',
      );
    }
  }

  private ensureCanOperateStock(role: string): void {
    if (!['Admin', 'Manager', 'Worker'].includes(role)) {
      throw new ForbiddenException(
        'You do not have permission to operate stock locations.',
      );
    }
  }

  private normalizeLabels(labels?: string[]): string[] {
    return Array.from(
      new Set(
        (labels ?? [])
          .map((label) => label.trim())
          .filter((label) => label.length > 0),
      ),
    ).slice(0, 12);
  }

  private normalizeLocationText(value?: string | null): string {
    return String(value ?? '').trim();
  }

  private getLocationCountry(value?: string | null): string {
    return this.normalizeLocationText(value) || 'Turkey';
  }

  private getLocationState(value?: string | null): string {
    return this.normalizeLocationText(value) || 'Istanbul';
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

  async ensureDefaultLocationsAndBalances(): Promise<void> {
    const companyIds = new Set<number>([DEFAULT_COMPANY_ID]);
    const itemCompanies = await this.itemModel.distinct('companyId');
    const userCompanies = await this.userModel.distinct('companyId');

    [...itemCompanies, ...userCompanies].forEach((companyId) => {
      const numericCompanyId = Number(companyId ?? DEFAULT_COMPANY_ID);
      if (Number.isInteger(numericCompanyId) && numericCompanyId > 0) {
        companyIds.add(numericCompanyId);
      }
    });

    for (const companyId of companyIds) {
      const defaultLocation = await this.ensureDefaultLocation(companyId);
      await this.migrateItemsToDefaultLocation(companyId, defaultLocation);
    }
  }

  async ensureDefaultLocation(
    companyId = DEFAULT_COMPANY_ID,
    createdByUserId: number | null = null,
  ): Promise<StockLocation> {
    const existingDefault = await this.locationModel
      .findOne({ companyId, isDefault: true })
      .lean();

    if (existingDefault) {
      return existingDefault;
    }

    const existingLocation = await this.locationModel
      .findOne({ companyId, name: 'Main Warehouse' })
      .lean();

    if (existingLocation) {
      await this.locationModel.updateOne(
        { companyId, id: existingLocation.id },
        {
          $set: {
            isDefault: true,
            status: existingLocation.status || 'Active',
          },
        },
      );

      return {
        ...existingLocation,
        isDefault: true,
        status: existingLocation.status || 'Active',
      };
    }

    const lastLocation = await this.locationModel
      .findOne()
      .sort({ id: -1 })
      .lean();
    const nextId = await this.countersService.next(
      'stockLocations',
      lastLocation?.id ?? 0,
    );

    return this.locationModel.create({
      id: nextId,
      companyId,
      name: 'Main Warehouse',
      code: 'MAIN',
      country: 'Turkey',
      state: 'Istanbul',
      address: '',
      phone: '',
      notes: 'Default stock location.',
      labels: ['Warehouse'],
      isDefault: true,
      status: 'Active',
      createdByUserId,
      createdAt: new Date().toISOString(),
    });
  }

  private async migrateItemsToDefaultLocation(
    companyId: number,
    defaultLocation: StockLocation,
  ): Promise<void> {
    const items = await this.itemModel.find({ companyId }).lean();

    for (const item of items) {
      const existingBalanceCount = await this.balanceModel.countDocuments({
        companyId,
        itemId: item.id,
      });

      if (existingBalanceCount === 0) {
        await this.createBalance(
          companyId,
          item.id,
          defaultLocation.id,
          Number(item.stock ?? 0),
        );
        continue;
      }

      await this.syncItemAggregateStock(companyId, item.id);
    }
  }

  private async createBalance(
    companyId: number,
    itemId: number,
    locationId: number,
    quantity = 0,
  ): Promise<StockBalanceDocument> {
    const lastBalance = await this.balanceModel
      .findOne()
      .sort({ id: -1 })
      .lean();
    const nextId = await this.countersService.next(
      'stockBalances',
      lastBalance?.id ?? 0,
    );

    return this.balanceModel.create({
      id: nextId,
      companyId,
      itemId,
      locationId,
      quantity: this.round(quantity),
      updatedAt: new Date().toISOString(),
    });
  }

  async findAll(currentUserIdHeader: string): Promise<StockLocation[]> {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanViewModule(currentUser, 'stockLocations');
    this.ensureCanView(currentUser.role);

    // Module access controls reference visibility for the Stock Locations page.
    // Assigned-location checks remain on operational stock actions below.
    return this.locationModel
      .find({ companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID })
      .sort({ isDefault: -1, name: 1 })
      .lean();
  }

  async findLookup(
    currentUserIdHeader: string,
    assignedOnly = false,
  ): Promise<Partial<StockLocation>[]> {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    const query: Record<string, unknown> = {
      companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
    };

    if (assignedOnly && !['Admin', 'Manager'].includes(currentUser.role)) {
      const assignedLocationIds = (currentUser.assignedLocationIds ?? [])
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0);
      query.id = { $in: assignedLocationIds };
    }

    return this.locationModel
      .find(query)
      .sort({ isDefault: -1, name: 1 })
      .select({
        id: 1,
        companyId: 1,
        name: 1,
        code: 1,
        status: 1,
        isDefault: 1,
        labels: 1,
        country: 1,
        state: 1,
        address: 1,
        phone: 1,
      })
      .lean();
  }

  async create(
    dto: CreateStockLocationDto,
    currentUserIdHeader: string,
  ): Promise<StockLocation> {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'stockLocations');
    this.ensureManager(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const name = dto.name.trim();

    if (!name) {
      throw new BadRequestException('Location name is required.');
    }

    const lastLocation = await this.locationModel
      .findOne()
      .sort({ id: -1 })
      .lean();
    const nextId = await this.countersService.next(
      'stockLocations',
      lastLocation?.id ?? 0,
    );

    if (dto.isDefault) {
      await this.locationModel.updateMany(
        { companyId },
        { $set: { isDefault: false } },
      );
    }

    return this.locationModel.create({
      id: nextId,
      companyId,
      name,
      code: dto.code?.trim() ?? '',
      country: this.getLocationCountry(dto.country),
      state: this.getLocationState(dto.state),
      address: this.normalizeLocationText(dto.address),
      phone: this.normalizeLocationText(dto.phone),
      notes: dto.notes?.trim() ?? '',
      labels: this.normalizeLabels(dto.labels),
      isDefault: !!dto.isDefault,
      status: dto.status ?? 'Active',
      createdByUserId: currentUser.id,
      createdAt: new Date().toISOString(),
    });
  }

  async update(
    id: number,
    dto: CreateStockLocationDto,
    currentUserIdHeader: string,
  ): Promise<StockLocation> {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'stockLocations');
    this.ensureManager(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const existing = await this.locationModel.findOne({ companyId, id }).lean();

    if (!existing) {
      throw new NotFoundException('Stock location not found.');
    }

    if (dto.isDefault) {
      await this.locationModel.updateMany(
        { companyId },
        { $set: { isDefault: false } },
      );
    }

    const updated = await this.locationModel.findOneAndUpdate(
      { companyId, id },
      {
        $set: {
          name: dto.name?.trim() || existing.name,
          code: dto.code?.trim() ?? existing.code ?? '',
          country: this.getLocationCountry(dto.country ?? existing.country),
          state: this.getLocationState(dto.state ?? existing.state),
          address: this.normalizeLocationText(dto.address ?? existing.address),
          phone: this.normalizeLocationText(dto.phone ?? existing.phone),
          notes: dto.notes?.trim() ?? existing.notes ?? '',
          labels:
            dto.labels === undefined
              ? existing.labels ?? []
              : this.normalizeLabels(dto.labels),
          isDefault: dto.isDefault ?? existing.isDefault,
          status: dto.status ?? existing.status,
        },
      },
      { returnDocument: 'after' },
    );

    if (!updated) {
      throw new NotFoundException('Stock location not found.');
    }

    if (existing.isDefault && updated.status === 'Inactive') {
      updated.status = 'Active';
      await updated.save();
      throw new BadRequestException('Default location must stay active.');
    }

    return updated;
  }

  async deactivate(
    id: number,
    currentUserIdHeader: string,
  ): Promise<StockLocation> {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'stockLocations');
    this.ensureManager(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const location = await this.locationModel.findOne({ companyId, id });

    if (!location) {
      throw new NotFoundException('Stock location not found.');
    }

    if (location.isDefault) {
      throw new BadRequestException('Default location must stay active.');
    }

    location.status = 'Inactive';
    await location.save();

    return location;
  }

  async getLocationOrDefault(
    companyId: number,
    locationId?: number | null,
  ): Promise<StockLocation> {
    if (
      locationId != null &&
      Number.isInteger(Number(locationId)) &&
      Number(locationId) > 0
    ) {
      const location = await this.locationModel
        .findOne({ companyId, id: Number(locationId), status: 'Active' })
        .lean();

      if (!location) {
        throw new NotFoundException('Selected stock location was not found.');
      }

      return location;
    }

    return this.ensureDefaultLocation(companyId);
  }

  async getItemLocationBalances(
    companyId: number,
    itemId: number,
  ): Promise<StockLocationBalanceView[]> {
    const [balances, locations] = await Promise.all([
      this.balanceModel.find({ companyId, itemId }).lean(),
      this.locationModel.find({ companyId }).lean(),
    ]);
    const locationById = new Map(
      locations.map((location) => [location.id, location]),
    );

    return balances
      .map((balance) => {
        const location = locationById.get(balance.locationId);

        return {
          locationId: balance.locationId,
          locationName: location?.name ?? `Location #${balance.locationId}`,
          locationCode: location?.code ?? '',
          quantity: this.round(balance.quantity),
          isDefault: !!location?.isDefault,
          status: location?.status ?? 'Active',
        };
      })
      .sort(
        (a, b) =>
          Number(b.isDefault) - Number(a.isDefault) ||
          a.locationName.localeCompare(b.locationName),
      );
  }

  async getBalancesByItemIds(
    companyId: number,
    itemIds: number[],
  ): Promise<Map<number, StockLocationBalanceView[]>> {
    const uniqueItemIds = Array.from(new Set(itemIds));
    const balances = await this.balanceModel
      .find({ companyId, itemId: { $in: uniqueItemIds } })
      .lean();
    const locations = await this.locationModel.find({ companyId }).lean();
    const locationById = new Map(
      locations.map((location) => [location.id, location]),
    );
    const balancesByItem = new Map<number, StockLocationBalanceView[]>();

    for (const balance of balances) {
      const location = locationById.get(balance.locationId);
      const entries = balancesByItem.get(balance.itemId) ?? [];
      entries.push({
        locationId: balance.locationId,
        locationName: location?.name ?? `Location #${balance.locationId}`,
        locationCode: location?.code ?? '',
        quantity: this.round(balance.quantity),
        isDefault: !!location?.isDefault,
        status: location?.status ?? 'Active',
      });
      balancesByItem.set(balance.itemId, entries);
    }

    for (const entries of balancesByItem.values()) {
      entries.sort(
        (a, b) =>
          Number(b.isDefault) - Number(a.isDefault) ||
          a.locationName.localeCompare(b.locationName),
      );
    }

    return balancesByItem;
  }

  async getAvailableQuantity(
    companyId: number,
    itemId: number,
    locationId?: number | null,
  ): Promise<{ location: StockLocation; quantity: number }> {
    const location = await this.getLocationOrDefault(companyId, locationId);
    const balance = await this.balanceModel
      .findOne({ companyId, itemId, locationId: location.id })
      .lean();

    return { location, quantity: this.round(balance?.quantity ?? 0) };
  }

  async adjustStockBalance(input: {
    companyId: number;
    itemId: number;
    locationId?: number | null;
    quantityChange: number;
  }): Promise<StockBalanceChangeResult> {
    const companyId = input.companyId ?? DEFAULT_COMPANY_ID;
    const item = await this.itemModel.findOne({ companyId, id: input.itemId });

    if (!item) {
      throw new NotFoundException('Item not found.');
    }

    if (!isValidQuantityForUnit(Math.abs(input.quantityChange), item.unit)) {
      throw new BadRequestException(getQuantityValidationMessage(item.unit));
    }

    const quantityChange = roundQuantityForUnit(
      input.quantityChange,
      item.unit,
    );
    const location = await this.getLocationOrDefault(
      companyId,
      input.locationId,
    );
    let balance: StockBalanceDocument | null = await this.balanceModel.findOne({
      companyId,
      itemId: item.id,
      locationId: location.id,
    });

    if (!balance) {
      await this.createBalance(companyId, item.id, location.id, 0);
      balance = await this.balanceModel.findOne({
        companyId,
        itemId: item.id,
        locationId: location.id,
      });
    }

    if (!balance) {
      throw new BadRequestException('Stock balance could not be prepared.');
    }

    const aggregateStockBefore = this.round(item.stock);
    const locationStockBefore = this.round(balance.quantity);
    const locationStockAfter = this.round(locationStockBefore + quantityChange);

    if (locationStockAfter < 0) {
      throw new BadRequestException(
        `${item.name} does not have enough stock in ${location.name}.`,
      );
    }

    balance.quantity = locationStockAfter;
    balance.updatedAt = new Date().toISOString();
    await balance.save();

    const aggregateStockAfter = await this.syncItemAggregateStock(
      companyId,
      item.id,
    );
    const refreshedItem = await this.itemModel
      .findOne({ companyId, id: item.id })
      .lean();

    return {
      item: refreshedItem ?? item.toObject(),
      location,
      aggregateStockBefore,
      aggregateStockAfter,
      locationStockBefore,
      locationStockAfter,
    };
  }

  async syncItemAggregateStock(
    companyId: number,
    itemId: number,
  ): Promise<number> {
    const balances = await this.balanceModel.find({ companyId, itemId }).lean();
    const totalStock = this.round(
      balances.reduce((sum, balance) => sum + Number(balance.quantity ?? 0), 0),
    );

    await this.itemModel.updateOne(
      { companyId, id: itemId },
      {
        $set: {
          stock: totalStock,
          status: getInventoryRecordStatus(totalStock),
        },
      },
    );

    return totalStock;
  }

  async createTransfer(
    dto: CreateStockTransferDto,
    currentUserIdHeader: string,
  ): Promise<StockTransfer> {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'stockTransfers');
    this.ensureCanOperateStock(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;

    if (dto.fromLocationId === dto.toLocationId) {
      throw new BadRequestException('Choose two different stock locations.');
    }

    const item = await this.itemModel
      .findOne({ companyId, id: dto.itemId })
      .lean();

    if (!item) {
      throw new NotFoundException('Item not found.');
    }

    if (!isValidQuantityForUnit(dto.quantity, item.unit)) {
      throw new BadRequestException(getQuantityValidationMessage(item.unit));
    }

    const quantity = roundQuantityForUnit(dto.quantity, item.unit);
    const fromLocation = await this.getLocationOrDefault(
      companyId,
      dto.fromLocationId,
    );
    const toLocation = await this.getLocationOrDefault(
      companyId,
      dto.toLocationId,
    );

    if (fromLocation.id === toLocation.id) {
      throw new BadRequestException('Choose two different stock locations.');
    }

    const decrease = await this.adjustStockBalance({
      companyId,
      itemId: item.id,
      locationId: fromLocation.id,
      quantityChange: -quantity,
    });

    try {
      const increase = await this.adjustStockBalance({
        companyId,
        itemId: item.id,
        locationId: toLocation.id,
        quantityChange: quantity,
      });
      const transfer = await this.createTransferRecord({
        companyId,
        item,
        fromLocation,
        toLocation,
        quantity,
        reason: dto.reason?.trim() ?? '',
        currentUser,
      });

      await this.createTransferMovement({
        companyId,
        item,
        transfer,
        fromLocation,
        toLocation,
        movementType: 'Stock Transfer Out',
        quantityChange: -quantity,
        stockBefore: decrease.locationStockBefore,
        stockAfter: decrease.locationStockAfter,
        locationId: fromLocation.id,
        locationName: fromLocation.name,
        currentUser,
        reason: dto.reason?.trim() ?? '',
      });
      await this.createTransferMovement({
        companyId,
        item,
        transfer,
        fromLocation,
        toLocation,
        movementType: 'Stock Transfer In',
        quantityChange: quantity,
        stockBefore: increase.locationStockBefore,
        stockAfter: increase.locationStockAfter,
        locationId: toLocation.id,
        locationName: toLocation.name,
        currentUser,
        reason: dto.reason?.trim() ?? '',
      });

      return transfer;
    } catch (error) {
      await this.adjustStockBalance({
        companyId,
        itemId: item.id,
        locationId: fromLocation.id,
        quantityChange: quantity,
      });
      throw error;
    }
  }

  private async createTransferRecord(input: {
    companyId: number;
    item: Product;
    fromLocation: StockLocation;
    toLocation: StockLocation;
    quantity: number;
    reason: string;
    currentUser: User;
  }): Promise<StockTransfer> {
    const lastTransfer = await this.transferModel
      .findOne()
      .sort({ id: -1 })
      .lean();
    const nextId = await this.countersService.next(
      'stockTransfers',
      lastTransfer?.id ?? 0,
    );

    return this.transferModel.create({
      id: nextId,
      companyId: input.companyId,
      itemId: input.item.id,
      itemName: input.item.name,
      itemUnit: normalizeItemUnit(input.item.unit),
      fromLocationId: input.fromLocation.id,
      fromLocationName: input.fromLocation.name,
      toLocationId: input.toLocation.id,
      toLocationName: input.toLocation.name,
      quantity: input.quantity,
      reason: input.reason,
      status: 'Active',
      createdByUserId: input.currentUser.id,
      createdByName: input.currentUser.name,
      createdAt: new Date().toISOString(),
    });
  }

  private async createTransferMovement(input: {
    companyId: number;
    item: Product;
    transfer: StockTransfer;
    fromLocation: StockLocation;
    toLocation: StockLocation;
    movementType: 'Stock Transfer Out' | 'Stock Transfer In';
    quantityChange: number;
    stockBefore: number;
    stockAfter: number;
    locationId: number;
    locationName: string;
    currentUser: User;
    reason: string;
    isReversal?: boolean;
    reversedFromMovementId?: number | null;
    reversalReason?: string | null;
  }): Promise<InventoryMovement> {
    const lastMovement = await this.movementModel
      .findOne()
      .sort({ id: -1 })
      .lean();
    const nextId = await this.countersService.next(
      'inventoryMovements',
      lastMovement?.id ?? 0,
    );

    return this.movementModel.create({
      id: nextId,
      companyId: input.companyId,
      itemId: input.item.id,
      itemName: input.item.name,
      itemType: input.item.itemType,
      itemUnit: normalizeItemUnit(input.item.unit),
      movementType: input.movementType,
      quantityChange: input.quantityChange,
      stockBefore: input.stockBefore,
      stockAfter: input.stockAfter,
      locationId: input.locationId,
      locationName: input.locationName,
      fromLocationId: input.fromLocation.id,
      fromLocationName: input.fromLocation.name,
      toLocationId: input.toLocation.id,
      toLocationName: input.toLocation.name,
      reason: 'Stock transferred',
      message:
        input.reason ||
        `${input.item.name} moved from ${input.fromLocation.name} to ${input.toLocation.name}.`,
      relatedEntityType: 'stockTransfer',
      relatedEntityId: input.transfer.id,
      actorUserId: input.currentUser.id,
      actorName: input.currentUser.name,
      isReversal: input.isReversal ?? false,
      reversedFromMovementId: input.reversedFromMovementId ?? null,
      reversalReason: input.reversalReason?.trim() ?? null,
      createdAt: new Date().toISOString(),
    });
  }

  async reverseTransfer(
    id: number,
    dto: ReverseStockTransferDto,
    currentUserIdHeader: string,
  ): Promise<{ message: string; transfer: StockTransfer }> {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'stockTransfers');
    this.ensureCanOperateStock(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const reason = dto.reason.trim();

    if (!reason) {
      throw new BadRequestException('Reversal reason is required.');
    }

    const transfer = await this.transferModel.findOne({ companyId, id });

    if (!transfer) {
      throw new NotFoundException('Stock transfer not found.');
    }

    if (transfer.status === 'Reversed') {
      throw new BadRequestException('This stock transfer has already been reversed.');
    }

    const item = await this.itemModel
      .findOne({ companyId, id: transfer.itemId })
      .lean();

    if (!item) {
      throw new NotFoundException('Transferred item was not found.');
    }

    const quantity = roundQuantityForUnit(transfer.quantity, item.unit);
    const fromLocation = await this.getLocationOrDefault(
      companyId,
      transfer.fromLocationId,
    );
    const toLocation = await this.getLocationOrDefault(
      companyId,
      transfer.toLocationId,
    );
    const originalMovements = await this.movementModel
      .find({
        companyId,
        relatedEntityType: 'stockTransfer',
        relatedEntityId: transfer.id,
        isReversal: { $ne: true },
      })
      .lean();
    const originalOutMovement = originalMovements.find(
      (movement) => movement.movementType === 'Stock Transfer Out',
    );
    const originalInMovement = originalMovements.find(
      (movement) => movement.movementType === 'Stock Transfer In',
    );
    const createdMovementIds: number[] = [];
    let sourceIncreased = false;

    const decreaseDestination = await this.adjustStockBalance({
      companyId,
      itemId: item.id,
      locationId: toLocation.id,
      quantityChange: -quantity,
    });

    try {
      const increaseSource = await this.adjustStockBalance({
        companyId,
        itemId: item.id,
        locationId: fromLocation.id,
        quantityChange: quantity,
      });
      sourceIncreased = true;

      const reverseOutMovement = await this.createTransferMovement({
        companyId,
        item,
        transfer,
        fromLocation: toLocation,
        toLocation: fromLocation,
        movementType: 'Stock Transfer Out',
        quantityChange: -quantity,
        stockBefore: decreaseDestination.locationStockBefore,
        stockAfter: decreaseDestination.locationStockAfter,
        locationId: toLocation.id,
        locationName: toLocation.name,
        currentUser,
        reason: `Reversal: ${reason}`,
        isReversal: true,
        reversedFromMovementId: originalInMovement?.id ?? null,
        reversalReason: reason,
      });
      createdMovementIds.push(reverseOutMovement.id);

      const reverseInMovement = await this.createTransferMovement({
        companyId,
        item,
        transfer,
        fromLocation: toLocation,
        toLocation: fromLocation,
        movementType: 'Stock Transfer In',
        quantityChange: quantity,
        stockBefore: increaseSource.locationStockBefore,
        stockAfter: increaseSource.locationStockAfter,
        locationId: fromLocation.id,
        locationName: fromLocation.name,
        currentUser,
        reason: `Reversal: ${reason}`,
        isReversal: true,
        reversedFromMovementId: originalOutMovement?.id ?? null,
        reversalReason: reason,
      });
      createdMovementIds.push(reverseInMovement.id);

      transfer.status = 'Reversed';
      transfer.reversedAt = new Date().toISOString();
      transfer.reversedByUserId = currentUser.id;
      transfer.reversedByName = currentUser.name;
      transfer.reversalReason = reason;
      const reversedTransfer = await transfer.save();

      try {
        await this.activityLogService.createActivity({
          actorUserId: currentUser.id,
          actorName: currentUser.name,
          actionType: 'stockTransfer.reversed',
          title: 'Stock transfer reversed',
          message: `${item.name} was moved back from ${toLocation.name} to ${fromLocation.name}. Reason: ${reason}`,
          entityType: 'item',
          entityId: item.id,
          metadata: {
            entityLabel: item.name,
            stockTransferId: transfer.id,
            quantity,
            unit: normalizeItemUnit(item.unit),
            fromLocationName: toLocation.name,
            toLocationName: fromLocation.name,
            reversalReason: reason,
          },
          companyId,
        });
      } catch {
        // Stock history is the source of truth; activity should not undo a safe reversal.
      }

      await this.notifyManagersOfTransferReversal(
        currentUser,
        companyId,
        item.name,
        transfer.id,
        reason,
      );

      return {
        message: 'Stock transfer reversed.',
        transfer: reversedTransfer.toObject(),
      };
    } catch (error) {
      await this.adjustStockBalance({
        companyId,
        itemId: item.id,
        locationId: toLocation.id,
        quantityChange: quantity,
      });

      if (sourceIncreased) {
        await this.adjustStockBalance({
          companyId,
          itemId: item.id,
          locationId: fromLocation.id,
          quantityChange: -quantity,
        });
      }

      if (createdMovementIds.length > 0) {
        await this.movementModel.deleteMany({ id: { $in: createdMovementIds } });
      }

      throw error;
    }
  }

  private async notifyManagersOfTransferReversal(
    currentUser: User,
    companyId: number,
    itemName: string,
    transferId: number,
    reason: string,
  ): Promise<void> {
    const recipients = await this.userModel
      .find({
        companyId,
        role: { $in: ['Admin', 'Manager'] },
        status: 'Active',
        id: { $ne: currentUser.id },
      })
      .select({ id: 1 })
      .lean();

    if (recipients.length === 0) {
      return;
    }

    try {
      await this.notificationsService.createForRecipients(
        recipients.map((recipient) => recipient.id),
        {
          actorUserId: currentUser.id,
          title: 'Stock transfer reversed',
          message: `${itemName} transfer #${transferId} was reversed. Reason: ${reason}`,
          type: 'stock.transfer.reversed',
          relatedEntityType: 'item',
        },
      );
    } catch {
      // Reversal is already recorded in stock history and activity.
    }
  }

  async findTransfers(currentUserIdHeader: string): Promise<StockTransfer[]> {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanViewModule(currentUser, 'stockTransfers');
    this.ensureCanView(currentUser.role);

    const transfers = await this.transferModel
      .find({ companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID })
      .sort({ createdAt: -1, id: -1 })
      .limit(100)
      .lean();

    return transfers;
  }
}
