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
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateFinancialRecordDto = void 0;
const class_validator_1 = require("class-validator");
const currency_constants_1 = require("../../currency/currency.constants");
const financial_record_schema_1 = require("../schemas/financial-record.schema");
class CreateFinancialRecordDto {
    type;
    category;
    adjustmentDirection;
    amount;
    currency;
    recordDate;
    title;
    description;
    paymentMethod;
    status;
}
exports.CreateFinancialRecordDto = CreateFinancialRecordDto;
__decorate([
    (0, class_validator_1.IsIn)(financial_record_schema_1.FINANCIAL_RECORD_TYPES),
    __metadata("design:type", String)
], CreateFinancialRecordDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateFinancialRecordDto.prototype, "category", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['Money In', 'Money Out']),
    __metadata("design:type", String)
], CreateFinancialRecordDto.prototype, "adjustmentDirection", void 0);
__decorate([
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.IsPositive)(),
    __metadata("design:type", Number)
], CreateFinancialRecordDto.prototype, "amount", void 0);
__decorate([
    (0, class_validator_1.IsIn)(currency_constants_1.SUPPORTED_CURRENCIES),
    __metadata("design:type", String)
], CreateFinancialRecordDto.prototype, "currency", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateFinancialRecordDto.prototype, "recordDate", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateFinancialRecordDto.prototype, "title", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateFinancialRecordDto.prototype, "description", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateFinancialRecordDto.prototype, "paymentMethod", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(financial_record_schema_1.FINANCIAL_RECORD_STATUSES),
    __metadata("design:type", String)
], CreateFinancialRecordDto.prototype, "status", void 0);
//# sourceMappingURL=create-financial-record.dto.js.map