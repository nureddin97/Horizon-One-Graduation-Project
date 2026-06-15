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
exports.JwtAuthGuard = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const public_decorator_1 = require("../decorators/public.decorator");
const jwt_service_1 = require("../jwt.service");
const user_schema_1 = require("../../users/schemas/user.schema");
const company_schema_1 = require("../../companies/schemas/company.schema");
const company_constants_1 = require("../../companies/company.constants");
let JwtAuthGuard = class JwtAuthGuard {
    reflector;
    jwtService;
    userModel;
    companyModel;
    constructor(reflector, jwtService, userModel, companyModel) {
        this.reflector = reflector;
        this.jwtService = jwtService;
        this.userModel = userModel;
        this.companyModel = companyModel;
    }
    async canActivate(context) {
        const isPublic = this.reflector.getAllAndOverride(public_decorator_1.IS_PUBLIC_ROUTE, [context.getHandler(), context.getClass()]);
        if (isPublic) {
            return true;
        }
        const request = context
            .switchToHttp()
            .getRequest();
        const token = this.extractBearerToken(request.headers.authorization);
        const payload = this.jwtService.verify(token);
        const user = await this.userModel
            .findOne({ id: payload.sub, status: 'Active' })
            .lean();
        if (!user) {
            throw new common_1.UnauthorizedException('Please log in to continue.');
        }
        const userWithCompany = {
            ...user,
            companyId: user.companyId ?? payload.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
        };
        if (!user.companyId) {
            await this.userModel.updateOne({ id: user.id }, { $set: { companyId: userWithCompany.companyId } });
        }
        const company = await this.companyModel
            .findOne({ id: userWithCompany.companyId })
            .lean();
        if (!company) {
            throw new common_1.UnauthorizedException('Company not found.');
        }
        if (!this.isCompanyUsable(company) &&
            !this.isWorkspaceSettingsRequest(context)) {
            throw new common_1.ForbiddenException('This workspace is currently suspended. Please check company settings.');
        }
        request.user = userWithCompany;
        return true;
    }
    isCompanyUsable(company) {
        return (company_constants_1.ACTIVE_COMPANY_STATUSES.includes(company.status) &&
            company_constants_1.ACTIVE_COMPANY_STATUSES.includes(company.subscriptionStatus));
    }
    isWorkspaceSettingsRequest(context) {
        const request = context.switchToHttp().getRequest();
        const url = request.url ?? '';
        return url.startsWith('/companies/current') || url.startsWith('/auth/me');
    }
    extractBearerToken(authorizationHeader) {
        if (!authorizationHeader) {
            throw new common_1.UnauthorizedException('Please log in to continue.');
        }
        const [type, token] = authorizationHeader.split(' ');
        if (type !== 'Bearer' || !token) {
            throw new common_1.UnauthorizedException('Please log in to continue.');
        }
        return token;
    }
};
exports.JwtAuthGuard = JwtAuthGuard;
exports.JwtAuthGuard = JwtAuthGuard = __decorate([
    (0, common_1.Injectable)(),
    __param(2, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __param(3, (0, mongoose_1.InjectModel)(company_schema_1.Company.name)),
    __metadata("design:paramtypes", [core_1.Reflector,
        jwt_service_1.JwtService,
        mongoose_2.Model,
        mongoose_2.Model])
], JwtAuthGuard);
//# sourceMappingURL=jwt-auth.guard.js.map