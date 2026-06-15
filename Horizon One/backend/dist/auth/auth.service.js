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
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const companies_service_1 = require("../companies/companies.service");
const company_constants_1 = require("../companies/company.constants");
const counters_service_1 = require("../counters/counters.service");
const user_schema_1 = require("../users/schemas/user.schema");
const accessibility_util_1 = require("../accessibility/accessibility.util");
const jwt_service_1 = require("./jwt.service");
const password_service_1 = require("./password.service");
let AuthService = class AuthService {
    userModel;
    jwtService;
    passwordService;
    companiesService;
    countersService;
    constructor(userModel, jwtService, passwordService, companiesService, countersService) {
        this.userModel = userModel;
        this.jwtService = jwtService;
        this.passwordService = passwordService;
        this.companiesService = companiesService;
        this.countersService = countersService;
    }
    async login(email, password) {
        const normalizedEmail = email.trim().toLowerCase();
        const user = await this.userModel
            .findOne({ email: normalizedEmail })
            .select('+passwordHash')
            .lean();
        if (!user) {
            throw new common_1.UnauthorizedException('Email or password is incorrect.');
        }
        if (user.status !== 'Active') {
            throw new common_1.ForbiddenException('Your account is inactive.');
        }
        const passwordMatches = await this.passwordService.verifyPassword(password, user.passwordHash);
        if (!passwordMatches) {
            throw new common_1.UnauthorizedException('Email or password is incorrect.');
        }
        const safeUser = this.toSafeUser({
            ...user,
            companyId: user.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
        });
        const company = await this.companiesService.getCurrentCompany(safeUser);
        const token = this.jwtService.sign({
            sub: safeUser.id,
            email: safeUser.email,
            name: safeUser.name,
            role: safeUser.role,
            isOwner: !!safeUser.isOwner,
            companyId: safeUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
        });
        return {
            accessToken: token,
            user: safeUser,
            company,
        };
    }
    async signup(signupDto) {
        const normalizedEmail = signupDto.email.trim().toLowerCase();
        if (signupDto.password !== signupDto.confirmPassword) {
            throw new common_1.ForbiddenException('Passwords do not match.');
        }
        const existingUser = await this.userModel
            .findOne({ email: normalizedEmail })
            .lean();
        if (existingUser) {
            throw new common_1.ForbiddenException('A user with this email already exists.');
        }
        const company = await this.companiesService.createForSignup(signupDto.companyName);
        const lastUser = await this.userModel.findOne().sort({ id: -1 }).lean();
        const userId = await this.countersService.next('users', lastUser?.id ?? 0);
        const user = await this.userModel.create({
            id: userId,
            companyId: company.id,
            name: signupDto.adminName.trim(),
            email: normalizedEmail,
            role: 'Admin',
            isOwner: true,
            status: 'Active',
            passwordHash: await this.passwordService.hashPassword(signupDto.password),
        });
        await this.companiesService.setCreatedByUser(company.id, user.id);
        const safeUser = this.toSafeUser(user.toObject());
        const token = this.jwtService.sign({
            sub: safeUser.id,
            email: safeUser.email,
            name: safeUser.name,
            role: safeUser.role,
            isOwner: !!safeUser.isOwner,
            companyId: safeUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
        });
        return {
            accessToken: token,
            user: safeUser,
            company: {
                ...company,
                createdByUserId: user.id,
            },
        };
    }
    async getProfile(user) {
        const safeUser = this.toSafeUser({
            ...user,
            companyId: user.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
        });
        return {
            user: safeUser,
            company: await this.companiesService.getCurrentCompany(safeUser),
        };
    }
    toSafeUser(user) {
        return {
            id: user.id,
            companyId: user.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            name: user.name,
            email: user.email,
            role: user.role,
            isOwner: !!user.isOwner,
            status: user.status,
            assignedLocationIds: user.assignedLocationIds ?? [],
            assignedLocations: user.assignedLocations ?? [],
            accessibility: (0, accessibility_util_1.resolveAccessibility)(user),
        };
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        jwt_service_1.JwtService,
        password_service_1.PasswordService,
        companies_service_1.CompaniesService,
        counters_service_1.CountersService])
], AuthService);
//# sourceMappingURL=auth.service.js.map