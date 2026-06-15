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
exports.RequestsController = void 0;
const common_1 = require("@nestjs/common");
const create_request_dto_1 = require("./dto/create-request.dto");
const resolve_request_dto_1 = require("./dto/resolve-request.dto");
const requests_service_1 = require("./requests.service");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const user_schema_1 = require("../users/schemas/user.schema");
let RequestsController = class RequestsController {
    requestsService;
    constructor(requestsService) {
        this.requestsService = requestsService;
    }
    create(currentUser, createRequestDto) {
        return this.requestsService.create(createRequestDto, String(currentUser.id));
    }
    findSent(currentUser) {
        return this.requestsService.findSent(String(currentUser.id));
    }
    findReceived(currentUser) {
        return this.requestsService.findReceived(String(currentUser.id));
    }
    getPendingReceivedCount(currentUser) {
        return this.requestsService.getPendingReceivedCount(String(currentUser.id));
    }
    findRelated(entityType, entityId, currentUser, limit) {
        return this.requestsService.findRelated(entityType, entityId, String(currentUser.id), limit ? Number(limit) : undefined);
    }
    getAuthorizedForwardTargets(id, currentUser) {
        return this.requestsService.getAuthorizedForwardTargets(id, String(currentUser.id));
    }
    forward(id, currentUser, body) {
        return this.requestsService.forward(id, body, String(currentUser.id));
    }
    approve(id, currentUser, resolveRequestDto) {
        return this.requestsService.approve(id, resolveRequestDto, String(currentUser.id));
    }
    reject(id, currentUser, resolveRequestDto) {
        return this.requestsService.reject(id, resolveRequestDto, String(currentUser.id));
    }
};
exports.RequestsController = RequestsController;
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User,
        create_request_dto_1.CreateRequestDto]),
    __metadata("design:returntype", void 0)
], RequestsController.prototype, "create", null);
__decorate([
    (0, common_1.Get)('sent'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User]),
    __metadata("design:returntype", void 0)
], RequestsController.prototype, "findSent", null);
__decorate([
    (0, common_1.Get)('received'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User]),
    __metadata("design:returntype", void 0)
], RequestsController.prototype, "findReceived", null);
__decorate([
    (0, common_1.Get)('received/pending-count'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User]),
    __metadata("design:returntype", void 0)
], RequestsController.prototype, "getPendingReceivedCount", null);
__decorate([
    (0, common_1.Get)('related/:entityType/:entityId'),
    __param(0, (0, common_1.Param)('entityType')),
    __param(1, (0, common_1.Param)('entityId', common_1.ParseIntPipe)),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __param(3, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Number, user_schema_1.User, String]),
    __metadata("design:returntype", void 0)
], RequestsController.prototype, "findRelated", null);
__decorate([
    (0, common_1.Get)(':id/authorized-forward-targets'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User]),
    __metadata("design:returntype", void 0)
], RequestsController.prototype, "getAuthorizedForwardTargets", null);
__decorate([
    (0, common_1.Patch)(':id/forward'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User, Object]),
    __metadata("design:returntype", void 0)
], RequestsController.prototype, "forward", null);
__decorate([
    (0, common_1.Patch)(':id/approve'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User,
        resolve_request_dto_1.ResolveRequestDto]),
    __metadata("design:returntype", void 0)
], RequestsController.prototype, "approve", null);
__decorate([
    (0, common_1.Patch)(':id/reject'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, user_schema_1.User,
        resolve_request_dto_1.ResolveRequestDto]),
    __metadata("design:returntype", void 0)
], RequestsController.prototype, "reject", null);
exports.RequestsController = RequestsController = __decorate([
    (0, common_1.Controller)('requests'),
    __metadata("design:paramtypes", [requests_service_1.RequestsService])
], RequestsController);
//# sourceMappingURL=requests.controller.js.map