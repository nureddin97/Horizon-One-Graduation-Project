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
exports.ReturnsController = void 0;
const common_1 = require("@nestjs/common");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const user_schema_1 = require("../users/schemas/user.schema");
const create_return_dto_1 = require("./dto/create-return.dto");
const update_refund_dto_1 = require("./dto/update-refund.dto");
const record_return_refund_dto_1 = require("./dto/record-return-refund.dto");
const receive_return_dto_1 = require("./dto/receive-return.dto");
const reverse_return_restock_dto_1 = require("./dto/reverse-return-restock.dto");
const update_return_dto_1 = require("./dto/update-return.dto");
const returns_service_1 = require("./returns.service");
let ReturnsController = class ReturnsController {
    returnsService;
    constructor(returnsService) {
        this.returnsService = returnsService;
    }
    findAll(currentUser, status, refundStatus, search) {
        return this.returnsService.findAll(currentUser, {
            status,
            refundStatus,
            search,
        });
    }
    findForOrder(currentUser, orderId) {
        return this.returnsService.findForOrder(currentUser, orderId);
    }
    findOne(currentUser, id) {
        return this.returnsService.findOne(currentUser, id);
    }
    create(currentUser, createReturnDto) {
        return this.returnsService.create(currentUser, createReturnDto);
    }
    update(currentUser, id, updateReturnDto) {
        return this.returnsService.update(currentUser, id, updateReturnDto);
    }
    approve(currentUser, id) {
        return this.returnsService.approve(currentUser, id);
    }
    reject(currentUser, id) {
        return this.returnsService.reject(currentUser, id);
    }
    receive(currentUser, id, receiveReturnDto) {
        return this.returnsService.receive(currentUser, id, receiveReturnDto);
    }
    reverseRestock(currentUser, id, reverseReturnRestockDto) {
        return this.returnsService.reverseRestock(currentUser, id, reverseReturnRestockDto);
    }
    complete(currentUser, id) {
        return this.returnsService.complete(currentUser, id);
    }
    cancel(currentUser, id) {
        return this.returnsService.cancel(currentUser, id);
    }
    updateRefund(currentUser, id, updateRefundDto) {
        return this.returnsService.updateRefund(currentUser, id, updateRefundDto);
    }
    recordRefund(currentUser, id, recordReturnRefundDto) {
        return this.returnsService.recordRefund(currentUser, id, recordReturnRefundDto);
    }
    cancelRefundRecord(currentUser, id, recordId) {
        return this.returnsService.cancelRefundRecord(currentUser, id, recordId);
    }
    remove(currentUser, id) {
        return this.returnsService.remove(currentUser, id);
    }
};
exports.ReturnsController = ReturnsController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)('status')),
    __param(2, (0, common_1.Query)('refundStatus')),
    __param(3, (0, common_1.Query)('search')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, String, String, String]),
    __metadata("design:returntype", void 0)
], ReturnsController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)('order/:orderId'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('orderId', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, Number]),
    __metadata("design:returntype", void 0)
], ReturnsController.prototype, "findForOrder", null);
__decorate([
    (0, common_1.Get)(':id'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, Number]),
    __metadata("design:returntype", void 0)
], ReturnsController.prototype, "findOne", null);
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User,
        create_return_dto_1.CreateReturnDto]),
    __metadata("design:returntype", void 0)
], ReturnsController.prototype, "create", null);
__decorate([
    (0, common_1.Put)(':id'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, Number, update_return_dto_1.UpdateReturnDto]),
    __metadata("design:returntype", void 0)
], ReturnsController.prototype, "update", null);
__decorate([
    (0, common_1.Post)(':id/approve'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, Number]),
    __metadata("design:returntype", void 0)
], ReturnsController.prototype, "approve", null);
__decorate([
    (0, common_1.Post)(':id/reject'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, Number]),
    __metadata("design:returntype", void 0)
], ReturnsController.prototype, "reject", null);
__decorate([
    (0, common_1.Post)(':id/receive'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, Number, receive_return_dto_1.ReceiveReturnDto]),
    __metadata("design:returntype", void 0)
], ReturnsController.prototype, "receive", null);
__decorate([
    (0, common_1.Post)(':id/reverse-restock'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, Number, reverse_return_restock_dto_1.ReverseReturnRestockDto]),
    __metadata("design:returntype", void 0)
], ReturnsController.prototype, "reverseRestock", null);
__decorate([
    (0, common_1.Post)(':id/complete'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, Number]),
    __metadata("design:returntype", void 0)
], ReturnsController.prototype, "complete", null);
__decorate([
    (0, common_1.Post)(':id/cancel'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, Number]),
    __metadata("design:returntype", void 0)
], ReturnsController.prototype, "cancel", null);
__decorate([
    (0, common_1.Post)(':id/refund'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, Number, update_refund_dto_1.UpdateRefundDto]),
    __metadata("design:returntype", void 0)
], ReturnsController.prototype, "updateRefund", null);
__decorate([
    (0, common_1.Post)(':id/record-refund'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, Number, record_return_refund_dto_1.RecordReturnRefundDto]),
    __metadata("design:returntype", void 0)
], ReturnsController.prototype, "recordRefund", null);
__decorate([
    (0, common_1.Post)(':id/refund-records/:recordId/cancel'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(2, (0, common_1.Param)('recordId', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, Number, Number]),
    __metadata("design:returntype", void 0)
], ReturnsController.prototype, "cancelRefundRecord", null);
__decorate([
    (0, common_1.Delete)(':id'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, Number]),
    __metadata("design:returntype", void 0)
], ReturnsController.prototype, "remove", null);
exports.ReturnsController = ReturnsController = __decorate([
    (0, common_1.Controller)('returns'),
    __metadata("design:paramtypes", [returns_service_1.ReturnsService])
], ReturnsController);
//# sourceMappingURL=returns.controller.js.map