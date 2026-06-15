import { ProductionJobStats, ProductionJobsService } from './production-jobs.service';
import { CreateProductionJobDto } from './dto/create-production-job.dto';
import { UpdateProductionJobStatusDto } from './dto/update-production-job-status.dto';
import { UpdateProductionJobDetailsDto } from './dto/update-production-job-details.dto';
import { CompleteProductionJobDto } from './dto/complete-production-job.dto';
import { ProductionJob } from './schemas/production-job.schema';
import { User } from '../users/schemas/user.schema';
export declare class ProductionJobsController {
    private readonly productionJobsService;
    constructor(productionJobsService: ProductionJobsService);
    findAll(currentUser: User): Promise<(import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>)[]>;
    getStats(currentUser: User): Promise<ProductionJobStats>;
    getReopenCheck(id: string, currentUser: User): Promise<{
        requiresRequest: boolean;
        message: string;
    }>;
    getMaterialRequirementsSummary(id: string, currentUser: User): Promise<import("../material-requirements/material-requirements.service").ProductionMaterialRequirementSummary[]>;
    getFinishedItemsSummary(id: string, currentUser: User): Promise<import("../product-stock-movements/product-stock-movements.service").ProductionOutputSummary[]>;
    create(currentUser: User, createProductionJobDto: CreateProductionJobDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    updateStatus(id: string, currentUser: User, updateProductionJobStatusDto: UpdateProductionJobStatusDto): Promise<ProductionJob>;
    complete(id: string, currentUser: User, completeProductionJobDto: CompleteProductionJobDto): Promise<ProductionJob>;
    update(id: string, currentUser: User, updateProductionJobDetailsDto: UpdateProductionJobDetailsDto): Promise<ProductionJob>;
    remove(id: string, currentUser: User): Promise<{
        message: string;
    }>;
}
