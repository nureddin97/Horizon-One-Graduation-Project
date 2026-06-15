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
exports.RecordReturnRefundDto = void 0;
const class_validator_1 = require("class-validator");
const currency_constants_1 = require("../../currency/currency.constants");
class RecordReturnRefundDto {
    amount;
    currency;
    refundDate;
    paymentMethod;
    note;
}
exports.RecordReturnRefundDto = RecordReturnRefundDto;
__decorate([
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.IsPositive)(),
    __metadata("design:type", Number)
], RecordReturnRefundDto.prototype, "amount", void 0);
__decorate([
    (0, class_validator_1.IsIn)(currency_constants_1.SUPPORTED_CURRENCIES),
    __metadata("design:type", String)
], RecordReturnRefundDto.prototype, "currency", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], RecordReturnRefundDto.prototype, "refundDate", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], RecordReturnRefundDto.prototype, "paymentMethod", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], RecordReturnRefundDto.prototype, "note", void 0);
//# sourceMappingURL=record-return-refund.dto.js.map