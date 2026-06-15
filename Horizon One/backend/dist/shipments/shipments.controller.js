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
exports.ShipmentsController = void 0;
const common_1 = require("@nestjs/common");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const user_schema_1 = require("../users/schemas/user.schema");
const create_shipment_dto_1 = require("./dto/create-shipment.dto");
const shipment_action_dto_1 = require("./dto/shipment-action.dto");
const shipments_service_1 = require("./shipments.service");
let ShipmentsController = class ShipmentsController {
    shipmentsService;
    constructor(shipmentsService) {
        this.shipmentsService = shipmentsService;
    }
    findAll(currentUser, orderId) {
        return this.shipmentsService.findAll(currentUser, orderId);
    }
    create(currentUser, createShipmentDto) {
        return this.shipmentsService.create(currentUser, createShipmentDto);
    }
    update(id, currentUser, updateShipmentDto) {
        return this.shipmentsService.update(id, currentUser, updateShipmentDto);
    }
    markReady(id, currentUser, dto) {
        return this.shipmentsService.markReady(id, currentUser, dto);
    }
    markShipped(id, currentUser, dto) {
        return this.shipmentsService.markShipped(id, currentUser, dto);
    }
    markDelivered(id, currentUser, dto) {
        return this.shipmentsService.markDelivered(id, currentUser, dto);
    }
    markIssue(id, currentUser, dto) {
        return this.shipmentsService.markIssue(id, currentUser, dto);
    }
    cancel(id, currentUser, dto) {
        return this.shipmentsService.cancel(id, currentUser, dto);
    }
    undoLatestAction(id, currentUser, dto) {
        return this.shipmentsService.undoLatestAction(id, currentUser, dto);
    }
};
exports.ShipmentsController = ShipmentsController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)('orderId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, String]),
    __metadata("design:returntype", void 0)
], ShipmentsController.prototype, "findAll", null);
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User,
        create_shipment_dto_1.CreateShipmentDto]),
    __metadata("design:returntype", void 0)
], ShipmentsController.prototype, "create", null);
__decorate([
    (0, common_1.Put)(':id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User,
        create_shipment_dto_1.CreateShipmentDto]),
    __metadata("design:returntype", void 0)
], ShipmentsController.prototype, "update", null);
__decorate([
    (0, common_1.Post)(':id/ready'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User,
        shipment_action_dto_1.ShipmentNoteDto]),
    __metadata("design:returntype", void 0)
], ShipmentsController.prototype, "markReady", null);
__decorate([
    (0, common_1.Post)(':id/shipped'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User,
        shipment_action_dto_1.ShipmentNoteDto]),
    __metadata("design:returntype", void 0)
], ShipmentsController.prototype, "markShipped", null);
__decorate([
    (0, common_1.Post)(':id/delivered'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User,
        shipment_action_dto_1.ShipmentDeliveredDto]),
    __metadata("design:returntype", void 0)
], ShipmentsController.prototype, "markDelivered", null);
__decorate([
    (0, common_1.Post)(':id/issue'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User,
        shipment_action_dto_1.ShipmentIssueDto]),
    __metadata("design:returntype", void 0)
], ShipmentsController.prototype, "markIssue", null);
__decorate([
    (0, common_1.Post)(':id/cancel'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User,
        shipment_action_dto_1.ShipmentNoteDto]),
    __metadata("design:returntype", void 0)
], ShipmentsController.prototype, "cancel", null);
__decorate([
    (0, common_1.Post)(':id/undo-latest-action'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User,
        shipment_action_dto_1.ShipmentNoteDto]),
    __metadata("design:returntype", void 0)
], ShipmentsController.prototype, "undoLatestAction", null);
exports.ShipmentsController = ShipmentsController = __decorate([
    (0, common_1.Controller)('shipments'),
    __metadata("design:paramtypes", [shipments_service_1.ShipmentsService])
], ShipmentsController);
//# sourceMappingURL=shipments.controller.js.map