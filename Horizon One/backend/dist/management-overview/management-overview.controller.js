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
exports.ManagementOverviewController = void 0;
const common_1 = require("@nestjs/common");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const user_schema_1 = require("../users/schemas/user.schema");
const management_overview_service_1 = require("./management-overview.service");
let ManagementOverviewController = class ManagementOverviewController {
    managementOverviewService;
    constructor(managementOverviewService) {
        this.managementOverviewService = managementOverviewService;
    }
    getOverview(currentUser, period) {
        return this.managementOverviewService.getOverview(String(currentUser.id), period);
    }
};
exports.ManagementOverviewController = ManagementOverviewController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)('period')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, String]),
    __metadata("design:returntype", void 0)
], ManagementOverviewController.prototype, "getOverview", null);
exports.ManagementOverviewController = ManagementOverviewController = __decorate([
    (0, common_1.Controller)('management-overview'),
    __metadata("design:paramtypes", [management_overview_service_1.ManagementOverviewService])
], ManagementOverviewController);
//# sourceMappingURL=management-overview.controller.js.map