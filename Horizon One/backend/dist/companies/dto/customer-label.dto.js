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
exports.CreateLocationLabelDto = exports.DeleteCustomerLabelDto = exports.CreateCustomerLabelDto = void 0;
const class_validator_1 = require("class-validator");
class CreateCustomerLabelDto {
    label;
    color;
}
exports.CreateCustomerLabelDto = CreateCustomerLabelDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateCustomerLabelDto.prototype, "label", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/),
    __metadata("design:type", String)
], CreateCustomerLabelDto.prototype, "color", void 0);
class DeleteCustomerLabelDto {
    removeFromCustomers;
}
exports.DeleteCustomerLabelDto = DeleteCustomerLabelDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], DeleteCustomerLabelDto.prototype, "removeFromCustomers", void 0);
class CreateLocationLabelDto {
    label;
    color;
}
exports.CreateLocationLabelDto = CreateLocationLabelDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateLocationLabelDto.prototype, "label", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/),
    __metadata("design:type", String)
], CreateLocationLabelDto.prototype, "color", void 0);
//# sourceMappingURL=customer-label.dto.js.map