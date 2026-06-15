import { Model } from 'mongoose';
import { Product } from '../products/schemas/product.schema';
import { InventoryMovementsService } from '../inventory-movements/inventory-movements.service';
import { ProductStockMovementDocument } from './schemas/product-stock-movement.schema';
import { CountersService } from '../counters/counters.service';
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
export declare class ProductStockMovementsService {
    private readonly movementModel;
    private readonly itemModel;
    private readonly inventoryMovementsService;
    private readonly countersService;
    private readonly stockLocationsService;
    constructor(movementModel: Model<ProductStockMovementDocument>, itemModel: Model<Product>, inventoryMovementsService: InventoryMovementsService, countersService: CountersService, stockLocationsService: StockLocationsService);
    private roundQuantity;
    private aggregateOrderItems;
    private getProductOutputItems;
    private createMovement;
    private refreshProductStatus;
    getActiveOutputsByProductionJob(productionJobId: number, companyId?: number): Promise<Map<number, number>>;
    hasActiveOutputs(productionJobId: number, companyId?: number): Promise<boolean>;
    getOutputSummaryForProductionJob(productionJobId: number, orderItems: OrderProductItem[], companyId?: number): Promise<ProductionOutputSummary[]>;
    addForProductionJob(productionJobId: number, orderItems: OrderProductItem[], context?: ProductStockMovementContext): Promise<boolean>;
    reverseForProductionJob(productionJobId: number, context?: ProductStockMovementContext): Promise<boolean>;
}
export {};
