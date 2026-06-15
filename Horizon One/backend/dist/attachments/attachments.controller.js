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
exports.AttachmentsController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const fs_1 = require("fs");
const multer_1 = require("multer");
const path_1 = require("path");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const user_schema_1 = require("../users/schemas/user.schema");
const attachments_service_1 = require("./attachments.service");
const uploadDirectory = (0, attachments_service_1.getUploadDirectory)();
if (!(0, fs_1.existsSync)(uploadDirectory)) {
    (0, fs_1.mkdirSync)(uploadDirectory, { recursive: true });
}
let AttachmentsController = class AttachmentsController {
    attachmentsService;
    constructor(attachmentsService) {
        this.attachmentsService = attachmentsService;
    }
    findForEntity(currentUser, entityType, entityId) {
        return this.attachmentsService.findForEntity(currentUser, entityType, entityId);
    }
    create(currentUser, file, entityType, entityId, description, isProof) {
        return this.attachmentsService.create(currentUser, { entityType, entityId, description, isProof: isProof === 'true' }, file);
    }
    async download(currentUser, id, response) {
        const attachment = await this.attachmentsService.getDownload(currentUser, id);
        return response.download(attachment.storagePath, attachment.originalName);
    }
    remove(currentUser, id) {
        return this.attachmentsService.remove(currentUser, id);
    }
};
exports.AttachmentsController = AttachmentsController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)('entityType')),
    __param(2, (0, common_1.Query)('entityId', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, String, Number]),
    __metadata("design:returntype", void 0)
], AttachmentsController.prototype, "findForEntity", null);
__decorate([
    (0, common_1.Post)(),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', {
        storage: (0, multer_1.diskStorage)({
            destination: uploadDirectory,
            filename: (_request, file, callback) => {
                const extension = (0, path_1.extname)(file.originalname).toLowerCase();
                const safeName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;
                callback(null, safeName);
            },
        }),
        limits: { fileSize: attachments_service_1.MAX_ATTACHMENT_SIZE_BYTES },
        fileFilter: (_request, file, callback) => {
            void file;
            callback(null, true);
        },
    })),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.UploadedFile)()),
    __param(2, (0, common_1.Query)('entityType')),
    __param(3, (0, common_1.Query)('entityId', common_1.ParseIntPipe)),
    __param(4, (0, common_1.Query)('description')),
    __param(5, (0, common_1.Query)('isProof')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, Object, String, Number, String, String]),
    __metadata("design:returntype", void 0)
], AttachmentsController.prototype, "create", null);
__decorate([
    (0, common_1.Get)(':id/download'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, Number, Object]),
    __metadata("design:returntype", Promise)
], AttachmentsController.prototype, "download", null);
__decorate([
    (0, common_1.Delete)(':id'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, Number]),
    __metadata("design:returntype", void 0)
], AttachmentsController.prototype, "remove", null);
exports.AttachmentsController = AttachmentsController = __decorate([
    (0, common_1.Controller)('attachments'),
    __metadata("design:paramtypes", [attachments_service_1.AttachmentsService])
], AttachmentsController);
//# sourceMappingURL=attachments.controller.js.map