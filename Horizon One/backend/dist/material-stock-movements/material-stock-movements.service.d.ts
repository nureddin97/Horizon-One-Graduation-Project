import { Model } from 'mongoose';
import { Product } from '../products/schemas/product.schema';
import { ProductionMaterialRequirementSummary } from '../material-requirements/material-requirements.service';
import { InventoryMovementsService } from '../inventory-movements/inventory-movements.service';
import { MaterialStockMovementDocument } from './schemas/material-stock-movement.schema';
import { CountersService } from '../counters/counters.service';
import { StockLocationsService } from '../stock-locations/stock-locations.service';
export type ProductionStockMovementContext = {
    actorUserId?: number | null;
    actorName?: string | null;
    jobNumber?: string;
    orderNumber?: string;
    companyId?: number;
    locationId?: number | null;
};
export declare class MaterialStockMovementsService {
    private readonly movementModel;
    private readonly itemModel;
    private readonly inventoryMovementsService;
    private readonly countersService;
    private readonly stockLocationsService;
    constructor(movementModel: Model<MaterialStockMovementDocument>, itemModel: Model<Product>, inventoryMovementsService: InventoryMovementsService, countersService: CountersService, stockLocationsService: StockLocationsService);
    private roundQuantity;
    private createMovement;
    private refreshMaterialStatus;
    getActiveDeductionsByProductionJob(productionJobId: number, companyId?: number): Promise<Map<number, number>>;
    hasActiveDeductions(productionJobId: number, companyId?: number): Promise<boolean>;
    assertEnoughStock(materials: ProductionMaterialRequirementSummary[], companyId?: number, locationId?: number | null): Promise<void>;
    deductForProductionJob(productionJobId: number, materials: ProductionMaterialRequirementSummary[], context?: ProductionStockMovementContext): Promise<boolean>;
    restoreForProductionJob(productionJobId: number, companyId?: number): Promise<boolean>;
    restoreForProductionJobWithContext(productionJobId: number, context?: ProductionStockMovementContext): Promise<boolean>;
}
