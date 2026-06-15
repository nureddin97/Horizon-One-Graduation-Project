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
exports.InventoryMovementsController = void 0;
const common_1 = require("@nestjs/common");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const user_schema_1 = require("../users/schemas/user.schema");
const adjust_stock_dto_1 = require("./dto/adjust-stock.dto");
const inventory_movements_service_1 = require("./inventory-movements.service");
let InventoryMovementsController = class InventoryMovementsController {
    inventoryMovementsService;
    constructor(inventoryMovementsService) {
        this.inventoryMovementsService = inventoryMovementsService;
    }
    findRecent(currentUser, itemType, movementGroup, since, search, locationId, limit) {
        return this.inventoryMovementsService.findRecent(String(currentUser.id), {
            itemType,
            movementGroup,
            since,
            search,
            locationId: locationId == null || locationId === 'All' ? 'All' : Number(locationId),
            limit: limit == null ? undefined : Number(limit),
        });
    }
    findForItem(id, currentUser, limit) {
        return this.inventoryMovementsService.findForItem(id, String(currentUser.id), limit == null ? undefined : Number(limit));
    }
    adjustStock(id, currentUser, adjustStockDto) {
        return this.inventoryMovementsService.adjustStock(id, adjustStockDto, String(currentUser.id));
    }
};
exports.InventoryMovementsController = InventoryMovementsController;
__decorate([
    (0, common_1.Get)('inventory-movements'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)('itemType')),
    __param(2, (0, common_1.Query)('movementGroup')),
    __param(3, (0, common_1.Query)('since')),
    __param(4, (0, common_1.Query)('search')),
    __param(5, (0, common_1.Query)('locationId')),
    __param(6, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, String, Object, String, String, String, String]),
    __metadata("design:returntype", void 0)
], InventoryMovementsController.prototype, "findRecent", null);
__decorate([
    (0, common_1.Get)('items/:id/stock-history'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User, String]),
    __metadata("design:returntype", void 0)
], InventoryMovementsController.prototype, "findForItem", null);
__decorate([
    (0, common_1.Patch)('items/:id/adjust-stock'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User,
        adjust_stock_dto_1.AdjustStockDto]),
    __metadata("design:returntype", void 0)
], InventoryMovementsController.prototype, "adjustStock", null);
exports.InventoryMovementsController = InventoryMovementsController = __decorate([
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [inventory_movements_service_1.InventoryMovementsService])
], InventoryMovementsController);
//# sourceMappingURL=inventory-movements.controller.js.map