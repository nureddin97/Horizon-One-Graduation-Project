import { User } from '../users/schemas/user.schema';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { InventoryMovementQuery, InventoryMovementsService } from './inventory-movements.service';
import type { InventoryMovementItemType } from './schemas/inventory-movement.schema';
export declare class InventoryMovementsController {
    private readonly inventoryMovementsService;
    constructor(inventoryMovementsService: InventoryMovementsService);
    findRecent(currentUser: User, itemType?: InventoryMovementItemType | 'All', movementGroup?: InventoryMovementQuery['movementGroup'], since?: string, search?: string, locationId?: string, limit?: string): Promise<(import("mongoose").Document<unknown, {}, import("./schemas/inventory-movement.schema").InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/inventory-movement.schema").InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>)[]>;
    findForItem(id: number, currentUser: User, limit?: string): Promise<(import("mongoose").Document<unknown, {}, import("./schemas/inventory-movement.schema").InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/inventory-movement.schema").InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>)[]>;
    adjustStock(id: number, currentUser: User, adjustStockDto: AdjustStockDto): Promise<{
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
        movement: import("./schemas/inventory-movement.schema").InventoryMovement;
        message: string;
    }>;
}
