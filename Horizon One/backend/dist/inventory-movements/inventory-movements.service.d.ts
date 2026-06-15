import { OnModuleInit } from '@nestjs/common';
import { Model } from 'mongoose';
import { Product } from '../products/schemas/product.schema';
import { User } from '../users/schemas/user.schema';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { NotificationsService } from '../notifications/notifications.service';
import { InventoryMovement, InventoryMovementDocument, InventoryMovementItemType, InventoryMovementType, InventoryRelatedEntityType } from './schemas/inventory-movement.schema';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { CountersService } from '../counters/counters.service';
import { StockLocationsService } from '../stock-locations/stock-locations.service';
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
    movementGroup?: 'All' | 'Manual' | 'Order' | 'Production' | 'Purchasing' | 'Returns' | 'Transfers';
    since?: string;
    search?: string;
    locationId?: number | 'All';
    limit?: number;
};
export declare class InventoryMovementsService implements OnModuleInit {
    private readonly movementModel;
    private readonly itemModel;
    private readonly userModel;
    private readonly activityLogService;
    private readonly notificationsService;
    private readonly countersService;
    private readonly stockLocationsService;
    constructor(movementModel: Model<InventoryMovementDocument>, itemModel: Model<Product>, userModel: Model<User>, activityLogService: ActivityLogService, notificationsService: NotificationsService, countersService: CountersService, stockLocationsService: StockLocationsService);
    onModuleInit(): Promise<void>;
    private roundQuantity;
    private getCurrentUserOrThrow;
    private ensureCanViewInventory;
    private ensureCanViewItemHistory;
    private ensureCanAdjustStock;
    private normalizeLimit;
    private buildMovementQuery;
    createMovement(input: CreateInventoryMovementInput): Promise<InventoryMovement>;
    removeMovementsByIds(ids: number[]): Promise<void>;
    findRecent(currentUserIdHeader: string, query: InventoryMovementQuery): Promise<(import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>)[]>;
    findForItem(itemId: number, currentUserIdHeader: string, limit?: number): Promise<(import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>)[]>;
    adjustStock(itemId: number, adjustStockDto: AdjustStockDto, currentUserIdHeader: string): Promise<{
        item: {
            stock: number;
            status: "Active" | "Out of Stock";
            minimumStockLevel: number;
            stockStatus: import("../items/item-stock.utils").ItemStockStatus;
            isInStock: boolean;
            isLowStock: boolean;
            isOutOfStock: boolean;
            id: number;
            companyId?: number;
            name: string;
            description: string;
            itemType: string;
            sku: string;
            category: string;
            unit: string;
            price: number;
            priceCurrency?: string;
            imageUrl?: string;
        };
        movement: InventoryMovement;
        message: string;
    }>;
}
