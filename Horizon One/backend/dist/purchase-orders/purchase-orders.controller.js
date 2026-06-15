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
exports.PurchaseOrdersController = void 0;
const common_1 = require("@nestjs/common");
const purchase_orders_service_1 = require("./purchase-orders.service");
const create_purchase_order_dto_1 = require("./dto/create-purchase-order.dto");
const receive_purchase_order_dto_1 = require("./dto/receive-purchase-order.dto");
const record_purchase_payment_dto_1 = require("./dto/record-purchase-payment.dto");
const reverse_purchase_receiving_dto_1 = require("./dto/reverse-purchase-receiving.dto");
const purchase_order_approval_action_dto_1 = require("./dto/purchase-order-approval-action.dto");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const user_schema_1 = require("../users/schemas/user.schema");
let PurchaseOrdersController = class PurchaseOrdersController {
    purchaseOrdersService;
    constructor(purchaseOrdersService) {
        this.purchaseOrdersService = purchaseOrdersService;
    }
    findAll(currentUser, status, search) {
        return this.purchaseOrdersService.findAll(String(currentUser.id), status, search);
    }
    create(currentUser, createPurchaseOrderDto) {
        return this.purchaseOrdersService.create(createPurchaseOrderDto, String(currentUser.id));
    }
    update(id, currentUser, updatePurchaseOrderDto) {
        return this.purchaseOrdersService.update(id, updatePurchaseOrderDto, String(currentUser.id));
    }
    receive(id, currentUser, receivePurchaseOrderDto) {
        return this.purchaseOrdersService.receive(id, receivePurchaseOrderDto, String(currentUser.id));
    }
    reverseReceiving(id, currentUser, reversePurchaseReceivingDto) {
        return this.purchaseOrdersService.reverseReceiving(id, reversePurchaseReceivingDto, String(currentUser.id));
    }
    recordPayment(id, currentUser, recordPurchasePaymentDto) {
        return this.purchaseOrdersService.recordPayment(id, recordPurchasePaymentDto, String(currentUser.id));
    }
    submitForApproval(id, currentUser) {
        return this.purchaseOrdersService.submitForApproval(id, String(currentUser.id));
    }
    approve(id, currentUser, body) {
        return this.purchaseOrdersService.approve(id, body, String(currentUser.id));
    }
    reject(id, currentUser, body) {
        return this.purchaseOrdersService.reject(id, body, String(currentUser.id));
    }
    reopen(id, currentUser) {
        return this.purchaseOrdersService.reopenRejected(id, String(currentUser.id));
    }
    markOrdered(id, currentUser) {
        return this.purchaseOrdersService.markOrdered(id, String(currentUser.id));
    }
    remove(id, currentUser) {
        return this.purchaseOrdersService.remove(id, String(currentUser.id));
    }
};
exports.PurchaseOrdersController = PurchaseOrdersController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)('status')),
    __param(2, (0, common_1.Query)('search')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, String, String]),
    __metadata("design:returntype", void 0)
], PurchaseOrdersController.prototype, "findAll", null);
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User,
        create_purchase_order_dto_1.CreatePurchaseOrderDto]),
    __metadata("design:returntype", void 0)
], PurchaseOrdersController.prototype, "create", null);
__decorate([
    (0, common_1.Put)(':id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User,
        create_purchase_order_dto_1.CreatePurchaseOrderDto]),
    __metadata("design:returntype", void 0)
], PurchaseOrdersController.prototype, "update", null);
__decorate([
    (0, common_1.Post)(':id/receive'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User,
        receive_purchase_order_dto_1.ReceivePurchaseOrderDto]),
    __metadata("design:returntype", void 0)
], PurchaseOrdersController.prototype, "receive", null);
__decorate([
    (0, common_1.Post)(':id/reverse-receiving'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User,
        reverse_purchase_receiving_dto_1.ReversePurchaseReceivingDto]),
    __metadata("design:returntype", void 0)
], PurchaseOrdersController.prototype, "reverseReceiving", null);
__decorate([
    (0, common_1.Post)(':id/record-payment'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User,
        record_purchase_payment_dto_1.RecordPurchasePaymentDto]),
    __metadata("design:returntype", void 0)
], PurchaseOrdersController.prototype, "recordPayment", null);
__decorate([
    (0, common_1.Post)(':id/submit-approval'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User]),
    __metadata("design:returntype", void 0)
], PurchaseOrdersController.prototype, "submitForApproval", null);
__decorate([
    (0, common_1.Post)(':id/approve'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User,
        purchase_order_approval_action_dto_1.PurchaseOrderApprovalActionDto]),
    __metadata("design:returntype", void 0)
], PurchaseOrdersController.prototype, "approve", null);
__decorate([
    (0, common_1.Post)(':id/reject'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User,
        purchase_order_approval_action_dto_1.RejectPurchaseOrderDto]),
    __metadata("design:returntype", void 0)
], PurchaseOrdersController.prototype, "reject", null);
__decorate([
    (0, common_1.Post)(':id/reopen'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User]),
    __metadata("design:returntype", void 0)
], PurchaseOrdersController.prototype, "reopen", null);
__decorate([
    (0, common_1.Post)(':id/mark-ordered'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User]),
    __metadata("design:returntype", void 0)
], PurchaseOrdersController.prototype, "markOrdered", null);
__decorate([
    (0, common_1.Delete)(':id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User]),
    __metadata("design:returntype", void 0)
], PurchaseOrdersController.prototype, "remove", null);
exports.PurchaseOrdersController = PurchaseOrdersController = __decorate([
    (0, common_1.Controller)('purchase-orders'),
    __metadata("design:paramtypes", [purchase_orders_service_1.PurchaseOrdersService])
], PurchaseOrdersController);
//# sourceMappingURL=purchase-orders.controller.js.map