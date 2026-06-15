import { ProductionOutputLineDto } from './production-output-line.dto';
export declare class CreateProductionJobDto {
    orderId?: number;
    connectionMode?: 'Internal' | 'Orders';
    relatedOrderIds?: number[];
    startDate: string;
    dueDate: string;
    notes?: string;
    materialSourceLocationId?: number;
    outputLocationId?: number;
    outputLines?: ProductionOutputLineDto[];
}
