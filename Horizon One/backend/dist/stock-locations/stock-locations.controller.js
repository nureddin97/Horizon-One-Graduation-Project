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
exports.StockLocationsController = void 0;
const common_1 = require("@nestjs/common");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const user_schema_1 = require("../users/schemas/user.schema");
const create_stock_location_dto_1 = require("./dto/create-stock-location.dto");
const create_stock_transfer_dto_1 = require("./dto/create-stock-transfer.dto");
const reverse_stock_transfer_dto_1 = require("./dto/reverse-stock-transfer.dto");
const stock_locations_service_1 = require("./stock-locations.service");
let StockLocationsController = class StockLocationsController {
    stockLocationsService;
    constructor(stockLocationsService) {
        this.stockLocationsService = stockLocationsService;
    }
    findAll(currentUser) {
        return this.stockLocationsService.findAll(String(currentUser.id));
    }
    findLookup(currentUser) {
        return this.stockLocationsService.findLookup(String(currentUser.id), false);
    }
    findAssignedLookup(currentUser) {
        return this.stockLocationsService.findLookup(String(currentUser.id), true);
    }
    create(createStockLocationDto, currentUser) {
        return this.stockLocationsService.create(createStockLocationDto, String(currentUser.id));
    }
    update(id, updateStockLocationDto, currentUser) {
        return this.stockLocationsService.update(id, updateStockLocationDto, String(currentUser.id));
    }
    deactivate(id, currentUser) {
        return this.stockLocationsService.deactivate(id, String(currentUser.id));
    }
    findTransfers(currentUser) {
        return this.stockLocationsService.findTransfers(String(currentUser.id));
    }
    createTransfer(createStockTransferDto, currentUser) {
        return this.stockLocationsService.createTransfer(createStockTransferDto, String(currentUser.id));
    }
    reverseTransfer(id, reverseStockTransferDto, currentUser) {
        return this.stockLocationsService.reverseTransfer(id, reverseStockTransferDto, String(currentUser.id));
    }
};
exports.StockLocationsController = StockLocationsController;
__decorate([
    (0, common_1.Get)('stock-locations'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User]),
    __metadata("design:returntype", void 0)
], StockLocationsController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)('stock-locations/lookup'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User]),
    __metadata("design:returntype", void 0)
], StockLocationsController.prototype, "findLookup", null);
__decorate([
    (0, common_1.Get)('stock-locations/lookup/assigned'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User]),
    __metadata("design:returntype", void 0)
], StockLocationsController.prototype, "findAssignedLookup", null);
__decorate([
    (0, common_1.Post)('stock-locations'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_stock_location_dto_1.CreateStockLocationDto,
        user_schema_1.User]),
    __metadata("design:returntype", void 0)
], StockLocationsController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)('stock-locations/:id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, create_stock_location_dto_1.CreateStockLocationDto,
        user_schema_1.User]),
    __metadata("design:returntype", void 0)
], StockLocationsController.prototype, "update", null);
__decorate([
    (0, common_1.Patch)('stock-locations/:id/deactivate'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User]),
    __metadata("design:returntype", void 0)
], StockLocationsController.prototype, "deactivate", null);
__decorate([
    (0, common_1.Get)('stock-transfers'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User]),
    __metadata("design:returntype", void 0)
], StockLocationsController.prototype, "findTransfers", null);
__decorate([
    (0, common_1.Post)('stock-transfers'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_stock_transfer_dto_1.CreateStockTransferDto,
        user_schema_1.User]),
    __metadata("design:returntype", void 0)
], StockLocationsController.prototype, "createTransfer", null);
__decorate([
    (0, common_1.Post)('stock-transfers/:id/reverse'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, reverse_stock_transfer_dto_1.ReverseStockTransferDto,
        user_schema_1.User]),
    __metadata("design:returntype", void 0)
], StockLocationsController.prototype, "reverseTransfer", null);
exports.StockLocationsController = StockLocationsController = __decorate([
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [stock_locations_service_1.StockLocationsService])
], StockLocationsController);
//# sourceMappingURL=stock-locations.controller.js.map