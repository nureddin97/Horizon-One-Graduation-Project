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
exports.GlobalSearchController = void 0;
const common_1 = require("@nestjs/common");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const user_schema_1 = require("../users/schemas/user.schema");
const global_search_service_1 = require("./global-search.service");
let GlobalSearchController = class GlobalSearchController {
    globalSearchService;
    constructor(globalSearchService) {
        this.globalSearchService = globalSearchService;
    }
    search(currentUser, query = '', module = 'all') {
        return this.globalSearchService.search(currentUser, query, module);
    }
};
exports.GlobalSearchController = GlobalSearchController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)('q')),
    __param(2, (0, common_1.Query)('module')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_schema_1.User, Object, Object]),
    __metadata("design:returntype", void 0)
], GlobalSearchController.prototype, "search", null);
exports.GlobalSearchController = GlobalSearchController = __decorate([
    (0, common_1.Controller)('global-search'),
    __metadata("design:paramtypes", [global_search_service_1.GlobalSearchService])
], GlobalSearchController);
//# sourceMappingURL=global-search.controller.js.map