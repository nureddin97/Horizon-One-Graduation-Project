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
exports.FinancialRecordsController = void 0;
const common_1 = require("@nestjs/common");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const user_schema_1 = require("../users/schemas/user.schema");
const create_financial_record_dto_1 = require("./dto/create-financial-record.dto");
const financial_record_action_dto_1 = require("./dto/financial-record-action.dto");
const financial_records_service_1 = require("./financial-records.service");
let FinancialRecordsController = class FinancialRecordsController {
    financialRecordsService;
    constructor(financialRecordsService) {
        this.financialRecordsService = financialRecordsService;
    }
    findAll(currentUser) {
        return this.financialRecordsService.findAll(currentUser);
    }
    summary(currentUser) {
        return this.financialRecordsService.summary(currentUser);
    }
    create(currentUser, dto) {
        return this.financialRecordsService.createManual(currentUser, dto);
    }
    confirm(currentUser, id) {
        return this.financialRecordsService.confirm(currentUser, id);
    }
    cancel(currentUser, id, _dto) {
        return this.financialRecordsService.cancel(currentUser, id);
    }
};
exports.FinancialRecordsController = FinancialRecordsController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User]),
    __metadata("design:returntype", void 0)
], FinancialRecordsController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)('summary'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User]),
    __metadata("design:returntype", void 0)
], FinancialRecordsController.prototype, "summary", null);
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User,
        create_financial_record_dto_1.CreateFinancialRecordDto]),
    __metadata("design:returntype", void 0)
], FinancialRecordsController.prototype, "create", null);
__decorate([
    (0, common_1.Post)(':id/confirm'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, Number]),
    __metadata("design:returntype", void 0)
], FinancialRecordsController.prototype, "confirm", null);
__decorate([
    (0, common_1.Post)(':id/cancel'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, Number, financial_record_action_dto_1.FinancialRecordActionDto]),
    __metadata("design:returntype", void 0)
], FinancialRecordsController.prototype, "cancel", null);
exports.FinancialRecordsController = FinancialRecordsController = __decorate([
    (0, common_1.Controller)('financial-records'),
    __metadata("design:paramtypes", [financial_records_service_1.FinancialRecordsService])
], FinancialRecordsController);
//# sourceMappingURL=financial-records.controller.js.map