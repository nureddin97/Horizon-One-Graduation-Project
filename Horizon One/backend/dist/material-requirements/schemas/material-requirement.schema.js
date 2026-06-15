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
exports.MaterialRequirementSchema = exports.MaterialRequirement = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const company_constants_1 = require("../../companies/company.constants");
let MaterialRequirement = class MaterialRequirement {
    id;
    companyId;
    productItemId;
    materialItemId;
    quantityPerUnit;
};
exports.MaterialRequirement = MaterialRequirement;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], MaterialRequirement.prototype, "id", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: company_constants_1.DEFAULT_COMPANY_ID }),
    __metadata("design:type", Number)
], MaterialRequirement.prototype, "companyId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], MaterialRequirement.prototype, "productItemId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], MaterialRequirement.prototype, "materialItemId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], MaterialRequirement.prototype, "quantityPerUnit", void 0);
exports.MaterialRequirement = MaterialRequirement = __decorate([
    (0, mongoose_1.Schema)({ versionKey: false })
], MaterialRequirement);
exports.MaterialRequirementSchema = mongoose_1.SchemaFactory.createForClass(MaterialRequirement);
exports.MaterialRequirementSchema.index({ companyId: 1, productItemId: 1, materialItemId: 1 }, { unique: true });
//# sourceMappingURL=material-requirement.schema.js.map