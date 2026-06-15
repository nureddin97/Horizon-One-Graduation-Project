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
exports.UserSchema = exports.User = exports.UserAccessibilityEntry = exports.UserAssignedLocation = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const company_constants_1 = require("../../companies/company.constants");
class UserAssignedLocation {
    id;
    name;
}
exports.UserAssignedLocation = UserAssignedLocation;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], UserAssignedLocation.prototype, "id", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], UserAssignedLocation.prototype, "name", void 0);
class UserAccessibilityEntry {
    moduleKey;
    accessLevel;
}
exports.UserAccessibilityEntry = UserAccessibilityEntry;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], UserAccessibilityEntry.prototype, "moduleKey", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 'viewer' }),
    __metadata("design:type", String)
], UserAccessibilityEntry.prototype, "accessLevel", void 0);
let User = class User {
    id;
    companyId;
    name;
    email;
    role;
    isOwner;
    status;
    assignedLocationIds;
    assignedLocations;
    accessibility;
    passwordHash;
};
exports.User = User;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], User.prototype, "id", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: company_constants_1.DEFAULT_COMPANY_ID }),
    __metadata("design:type", Number)
], User.prototype, "companyId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], User.prototype, "name", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, unique: true }),
    __metadata("design:type", String)
], User.prototype, "email", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], User.prototype, "role", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: false }),
    __metadata("design:type", Boolean)
], User.prototype, "isOwner", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], User.prototype, "status", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: [Number], default: [] }),
    __metadata("design:type", Array)
], User.prototype, "assignedLocationIds", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: [UserAssignedLocation], default: [] }),
    __metadata("design:type", Array)
], User.prototype, "assignedLocations", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: [UserAccessibilityEntry], default: [] }),
    __metadata("design:type", Array)
], User.prototype, "accessibility", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, select: false }),
    __metadata("design:type", String)
], User.prototype, "passwordHash", void 0);
exports.User = User = __decorate([
    (0, mongoose_1.Schema)({ versionKey: false })
], User);
exports.UserSchema = mongoose_1.SchemaFactory.createForClass(User);
exports.UserSchema.index({ companyId: 1, isOwner: 1 }, { unique: true, partialFilterExpression: { isOwner: true } });
//# sourceMappingURL=user.schema.js.map