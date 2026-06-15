"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductionJobsController = void 0;
const common_1 = require("@nestjs/common");
const production_jobs_service_1 = require("./production-jobs.service");
const create_production_job_dto_1 = require("./dto/create-production-job.dto");
const update_production_job_status_dto_1 = require("./dto/update-production-job-status.dto");
const update_production_job_details_dto_1 = require("./dto/update-production-job-details.dto");
const complete_production_job_dto_1 = require("./dto/complete-production-job.dto");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const user_schema_1 = require("../users/schemas/user.schema");
let ProductionJobsController = class ProductionJobsController {
    productionJobsService;
    constructor(productionJobsService) {
        this.productionJobsService = productionJobsService;
    }
    findAll(currentUser) {
        return this.productionJobsService.findAll(String(currentUser.id));
    }
    getStats(currentUser) {
        return this.productionJobsService.getStats(String(currentUser.id));
    }
    getReopenCheck(id, currentUser) {
        return this.productionJobsService.getReopenCheck(Number(id), String(currentUser.id));
    }
    getMaterialRequirementsSummary(id, currentUser) {
        return this.productionJobsService.getMaterialRequirementsSummary(Number(id), String(currentUser.id));
    }
    getFinishedItemsSummary(id, currentUser) {
        return this.productionJobsService.getFinishedItemsSummary(Number(id), String(currentUser.id));
    }
    create(currentUser, createProductionJobDto) {
        return this.productionJobsService.create(createProductionJobDto, String(currentUser.id));
    }
    updateStatus(id, currentUser, updateProductionJobStatusDto) {
        return this.productionJobsService.updateStatus(Number(id), updateProductionJobStatusDto, String(currentUser.id));
    }
    complete(id, currentUser, completeProductionJobDto) {
        return this.productionJobsService.complete(Number(id), completeProductionJobDto, String(currentUser.id));
    }
    update(id, currentUser, updateProductionJobDetailsDto) {
        return this.productionJobsService.update(Number(id), updateProductionJobDetailsDto, String(currentUser.id));
    }
    remove(id, currentUser) {
        return this.productionJobsService.remove(Number(id), String(currentUser.id));
    }
};
exports.ProductionJobsController = ProductionJobsController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User]),
    __metadata("design:returntype", void 0)
], ProductionJobsController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)('stats'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User]),
    __metadata("design:returntype", Promise)
], ProductionJobsController.prototype, "getStats", null);
__decorate([
    (0, common_1.Get)(':id/reopen-check'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, user_schema_1.User]),
    __metadata("design:returntype", void 0)
], ProductionJobsController.prototype, "getReopenCheck", null);
__decorate([
    (0, common_1.Get)(':id/material-requirements'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, user_schema_1.User]),
    __metadata("design:returntype", void 0)
], ProductionJobsController.prototype, "getMaterialRequirementsSummary", null);
__decorate([
    (0, common_1.Get)(':id/finished-items'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, user_schema_1.User]),
    __metadata("design:returntype", void 0)
], ProductionJobsController.prototype, "getFinishedItemsSummary", null);
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User,
        create_production_job_dto_1.CreateProductionJobDto]),
    __metadata("design:returntype", void 0)
], ProductionJobsController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)(':id/status'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, user_schema_1.User,
        update_production_job_status_dto_1.UpdateProductionJobStatusDto]),
    __metadata("design:returntype", void 0)
], ProductionJobsController.prototype, "updateStatus", null);
__decorate([
    (0, common_1.Post)(':id/complete'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, user_schema_1.User,
        complete_production_job_dto_1.CompleteProductionJobDto]),
    __metadata("design:returntype", void 0)
], ProductionJobsController.prototype, "complete", null);
__decorate([
    (0, common_1.Patch)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, user_schema_1.User,
        update_production_job_details_dto_1.UpdateProductionJobDetailsDto]),
    __metadata("design:returntype", Promise)
], ProductionJobsController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, user_schema_1.User]),
    __metadata("design:returntype", void 0)
], ProductionJobsController.prototype, "remove", null);
exports.ProductionJobsController = ProductionJobsController = __decorate([
    (0, common_1.Controller)('production-jobs'),
    __metadata("design:paramtypes", [production_jobs_service_1.ProductionJobsService])
], ProductionJobsController);
//# sourceMappingURL=production-jobs.controller.js.map