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
exports.CompaniesService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const counters_service_1 = require("../counters/counters.service");
const customer_schema_1 = require("../customers/schemas/customer.schema");
const stock_location_schema_1 = require("../stock-locations/schemas/stock-location.schema");
const company_constants_1 = require("./company.constants");
const company_schema_1 = require("./schemas/company.schema");
const currency_constants_1 = require("../currency/currency.constants");
const accessibility_util_1 = require("../accessibility/accessibility.util");
let CompaniesService = class CompaniesService {
    companyModel;
    customerModel;
    stockLocationModel;
    countersService;
    defaultCustomerLabelColor = '#1d4ed8';
    defaultLocationLabelColor = '#0f766e';
    constructor(companyModel, customerModel, stockLocationModel, countersService) {
        this.companyModel = companyModel;
        this.customerModel = customerModel;
        this.stockLocationModel = stockLocationModel;
        this.countersService = countersService;
    }
    async onModuleInit() {
        await this.ensureDefaultCompany();
    }
    async ensureDefaultCompany() {
        const existingCompany = await this.companyModel
            .findOne({ id: company_constants_1.DEFAULT_COMPANY_ID })
            .lean();
        if (existingCompany) {
            if (!existingCompany.baseCurrency) {
                await this.companyModel.updateOne({ id: existingCompany.id }, { $set: { baseCurrency: currency_constants_1.DEFAULT_CURRENCY } });
                return { ...existingCompany, baseCurrency: currency_constants_1.DEFAULT_CURRENCY };
            }
            return existingCompany;
        }
        const now = new Date().toISOString();
        const defaultCompany = await this.companyModel.create({
            id: company_constants_1.DEFAULT_COMPANY_ID,
            name: company_constants_1.DEFAULT_COMPANY_NAME,
            slug: company_constants_1.DEFAULT_COMPANY_SLUG,
            baseCurrency: currency_constants_1.DEFAULT_CURRENCY,
            status: company_constants_1.DEFAULT_COMPANY_STATUS,
            subscriptionPlan: company_constants_1.DEFAULT_SUBSCRIPTION_PLAN,
            subscriptionStatus: company_constants_1.DEFAULT_SUBSCRIPTION_STATUS,
            trialEndsAt: this.addDaysIso(30),
            subscriptionEndsAt: null,
            createdAt: now,
            createdByUserId: null,
            settings: {},
        });
        return defaultCompany.toObject();
    }
    async createForSignup(companyName) {
        const name = companyName.trim();
        if (!name) {
            throw new common_1.BadRequestException('Company name is required.');
        }
        const slugBase = this.slugify(name);
        const existingCompany = await this.companyModel
            .findOne({ slug: slugBase })
            .lean();
        const slug = existingCompany
            ? `${slugBase}-${Date.now().toString(36)}`
            : slugBase;
        const lastCompany = await this.companyModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const id = await this.countersService.next('companies', lastCompany?.id ?? company_constants_1.DEFAULT_COMPANY_ID);
        const now = new Date().toISOString();
        const company = await this.companyModel.create({
            id,
            name,
            slug,
            baseCurrency: currency_constants_1.DEFAULT_CURRENCY,
            status: company_constants_1.DEFAULT_COMPANY_STATUS,
            subscriptionPlan: company_constants_1.DEFAULT_SUBSCRIPTION_PLAN,
            subscriptionStatus: company_constants_1.DEFAULT_SUBSCRIPTION_STATUS,
            trialEndsAt: this.addDaysIso(30),
            subscriptionEndsAt: null,
            createdAt: now,
            createdByUserId: null,
            settings: {},
        });
        return company.toObject();
    }
    async setCreatedByUser(companyId, userId) {
        await this.companyModel.updateOne({ id: companyId }, { $set: { createdByUserId: userId } });
    }
    async getCurrentCompany(currentUser) {
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const company = await this.companyModel.findOne({ id: companyId }).lean();
        if (!company) {
            throw new common_1.NotFoundException('Company not found.');
        }
        if (!company.baseCurrency) {
            await this.companyModel.updateOne({ id: company.id }, { $set: { baseCurrency: currency_constants_1.DEFAULT_CURRENCY } });
            return { ...company, baseCurrency: currency_constants_1.DEFAULT_CURRENCY };
        }
        return company;
    }
    async updateCurrentCompany(currentUser, updateCompanyDto) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'companySettings');
        if (currentUser.role !== 'Admin') {
            throw new common_1.ForbiddenException('You do not have permission to update company settings.');
        }
        const name = updateCompanyDto.name.trim();
        if (!name) {
            throw new common_1.BadRequestException('Company name is required.');
        }
        const slug = updateCompanyDto.slug
            ? this.slugify(updateCompanyDto.slug)
            : this.slugify(name);
        const duplicateCompany = await this.companyModel
            .findOne({
            slug,
            id: { $ne: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID },
        })
            .lean();
        if (duplicateCompany) {
            throw new common_1.BadRequestException('This workspace code is already in use.');
        }
        const baseCurrency = (0, currency_constants_1.normalizeCurrency)(updateCompanyDto.baseCurrency, currency_constants_1.DEFAULT_CURRENCY);
        const updatedCompany = await this.companyModel.findOneAndUpdate({ id: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID }, { $set: { name, slug, baseCurrency } }, { returnDocument: 'after', runValidators: true });
        if (!updatedCompany) {
            throw new common_1.NotFoundException('Company not found.');
        }
        return updatedCompany;
    }
    async getCustomerLabels(currentUser) {
        this.ensureCanReadCustomerLabels(currentUser);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const company = await this.companyModel.findOne({ id: companyId }).lean();
        if (!company) {
            throw new common_1.NotFoundException('Company not found.');
        }
        const configuredLabels = this.getConfiguredCustomerLabels(company);
        const existingCustomerLabels = await this.customerModel.distinct('labels', {
            companyId,
        });
        const labelsByName = new Map(configuredLabels.map((label) => [label.label, { ...label, legacy: false }]));
        for (const label of existingCustomerLabels) {
            if (typeof label !== 'string' || !label.trim() || labelsByName.has(label)) {
                continue;
            }
            labelsByName.set(label, {
                label,
                color: this.defaultCustomerLabelColor,
                legacy: true,
            });
        }
        const labels = await Promise.all(Array.from(labelsByName.values()).map(async (label) => ({
            ...label,
            usageCount: await this.customerModel.countDocuments({
                companyId,
                labels: label.label,
            }),
        })));
        return labels.sort((left, right) => left.label.localeCompare(right.label));
    }
    async createCustomerLabel(currentUser, dto) {
        this.ensureCanManageCompanyLabels(currentUser.role);
        this.ensureCanManageCustomerLabels(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const label = dto.label.trim();
        if (!label) {
            throw new common_1.BadRequestException('Customer label is required.');
        }
        const color = this.normalizeColor(dto.color);
        const company = await this.companyModel.findOne({ id: companyId }).lean();
        if (!company) {
            throw new common_1.NotFoundException('Company not found.');
        }
        const labels = this.getConfiguredCustomerLabels(company);
        const existing = labels.find((item) => item.label.toLowerCase() === label.toLowerCase());
        if (existing) {
            existing.color = color;
        }
        else {
            labels.push({ label, color });
        }
        await this.companyModel.updateOne({ id: companyId }, { $set: { 'settings.customerLabels': labels } });
        return this.getCustomerLabels(currentUser);
    }
    async deleteCustomerLabel(currentUser, labelParam, removeFromCustomers) {
        this.ensureCanManageCompanyLabels(currentUser.role);
        this.ensureCanManageCustomerLabels(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const label = decodeURIComponent(labelParam).trim();
        if (!label) {
            throw new common_1.BadRequestException('Customer label is required.');
        }
        const usageCount = await this.customerModel.countDocuments({
            companyId,
            labels: label,
        });
        if (usageCount > 0 && !removeFromCustomers) {
            throw new common_1.BadRequestException(`This label is used by ${usageCount} customer(s). Confirm removal from customers first.`);
        }
        const company = await this.companyModel.findOne({ id: companyId }).lean();
        if (!company) {
            throw new common_1.NotFoundException('Company not found.');
        }
        const labels = this
            .getConfiguredCustomerLabels(company)
            .filter((item) => item.label !== label);
        if (usageCount > 0) {
            await this.customerModel.updateMany({ companyId, labels: label }, { $pull: { labels: label } });
        }
        await this.companyModel.updateOne({ id: companyId }, { $set: { 'settings.customerLabels': labels } });
        return this.getCustomerLabels(currentUser);
    }
    async getLocationLabels(currentUser) {
        this.ensureCanReadLocationLabels(currentUser);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const company = await this.companyModel.findOne({ id: companyId }).lean();
        if (!company) {
            throw new common_1.NotFoundException('Company not found.');
        }
        const configuredLabels = this.getConfiguredLocationLabels(company, companyId);
        const existingLocationLabels = await this.stockLocationModel.distinct('labels', { companyId });
        const labelsByName = new Map(configuredLabels.map((label) => [label.label, { ...label, legacy: false }]));
        for (const label of existingLocationLabels) {
            if (typeof label !== 'string' || !label.trim() || labelsByName.has(label)) {
                continue;
            }
            labelsByName.set(label, {
                id: this.stableLabelId(label),
                companyId,
                label,
                color: this.defaultLocationLabelColor,
                createdAt: '',
                updatedAt: '',
                legacy: true,
            });
        }
        const labels = await Promise.all(Array.from(labelsByName.values()).map(async (label) => ({
            ...label,
            usageCount: await this.stockLocationModel.countDocuments({
                companyId,
                labels: label.label,
            }),
        })));
        return labels.sort((left, right) => left.label.localeCompare(right.label));
    }
    async createLocationLabel(currentUser, dto) {
        this.ensureCanManageCompanyLabels(currentUser.role);
        this.ensureCanManageLocationLabels(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const label = dto.label.trim();
        if (!label) {
            throw new common_1.BadRequestException('Location label is required.');
        }
        const color = this.normalizeLocationColor(dto.color);
        const company = await this.companyModel.findOne({ id: companyId }).lean();
        if (!company) {
            throw new common_1.NotFoundException('Company not found.');
        }
        const now = new Date().toISOString();
        const labels = this.getConfiguredLocationLabels(company, companyId);
        const existing = labels.find((item) => item.label.toLowerCase() === label.toLowerCase());
        if (existing) {
            existing.color = color;
            existing.updatedAt = now;
        }
        else {
            labels.push({
                id: this.getNextLocationLabelId(labels),
                companyId,
                label,
                color,
                createdAt: now,
                updatedAt: now,
            });
        }
        await this.companyModel.updateOne({ id: companyId }, { $set: { 'settings.locationLabels': labels } });
        return this.getLocationLabels(currentUser);
    }
    async deleteLocationLabel(currentUser, labelParam, removeFromLocations) {
        this.ensureCanManageCompanyLabels(currentUser.role);
        this.ensureCanManageLocationLabels(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const label = decodeURIComponent(labelParam).trim();
        if (!label) {
            throw new common_1.BadRequestException('Location label is required.');
        }
        const usageCount = await this.stockLocationModel.countDocuments({
            companyId,
            labels: label,
        });
        if (usageCount > 0 && !removeFromLocations) {
            throw new common_1.BadRequestException(`This label is used by ${usageCount} location(s). Confirm removal from locations first.`);
        }
        const company = await this.companyModel.findOne({ id: companyId }).lean();
        if (!company) {
            throw new common_1.NotFoundException('Company not found.');
        }
        const labels = this
            .getConfiguredLocationLabels(company, companyId)
            .filter((item) => item.label !== label);
        if (usageCount > 0) {
            await this.stockLocationModel.updateMany({ companyId, labels: label }, { $pull: { labels: label } });
        }
        await this.companyModel.updateOne({ id: companyId }, { $set: { 'settings.locationLabels': labels } });
        return this.getLocationLabels(currentUser);
    }
    isCompanyUsable(company) {
        return (company_constants_1.ACTIVE_COMPANY_STATUSES.includes(company.status) &&
            company_constants_1.ACTIVE_COMPANY_STATUSES.includes(company.subscriptionStatus));
    }
    slugify(value) {
        const slug = value
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');
        return slug || `workspace-${Date.now().toString(36)}`;
    }
    getConfiguredCustomerLabels(company) {
        const rawLabels = company.settings?.['customerLabels'];
        if (!Array.isArray(rawLabels)) {
            return [];
        }
        return rawLabels
            .map((item) => {
            if (typeof item === 'string') {
                return {
                    label: item.trim(),
                    color: this.defaultCustomerLabelColor,
                };
            }
            if (!item || typeof item !== 'object') {
                return null;
            }
            const label = String(item.label ?? '').trim();
            const color = this.normalizeColor(String(item.color ?? ''));
            return label ? { label, color } : null;
        })
            .filter((item) => !!item);
    }
    normalizeColor(color) {
        const value = color?.trim() || this.defaultCustomerLabelColor;
        return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value)
            ? value
            : this.defaultCustomerLabelColor;
    }
    getConfiguredLocationLabels(company, companyId) {
        const rawLabels = company.settings?.['locationLabels'];
        if (!Array.isArray(rawLabels)) {
            return [];
        }
        return rawLabels
            .map((item) => {
            if (typeof item === 'string') {
                return {
                    id: this.stableLabelId(item),
                    companyId,
                    label: item.trim(),
                    color: this.defaultLocationLabelColor,
                    createdAt: '',
                    updatedAt: '',
                };
            }
            if (!item || typeof item !== 'object') {
                return null;
            }
            const raw = item;
            const label = String(raw.label ?? '').trim();
            return label
                ? {
                    id: Number(raw.id) || this.stableLabelId(label),
                    companyId: Number(raw.companyId) || companyId,
                    label,
                    color: this.normalizeLocationColor(String(raw.color ?? '')),
                    createdAt: String(raw.createdAt ?? ''),
                    updatedAt: String(raw.updatedAt ?? ''),
                }
                : null;
        })
            .filter((item) => !!item);
    }
    normalizeLocationColor(color) {
        const value = color?.trim() || this.defaultLocationLabelColor;
        return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value)
            ? value
            : this.defaultLocationLabelColor;
    }
    getNextLocationLabelId(labels) {
        return labels.reduce((max, label) => Math.max(max, label.id), 0) + 1;
    }
    stableLabelId(label) {
        return (Array.from(label).reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) % 100000, 17) + 100000);
    }
    ensureCanReadCustomerLabels(currentUser) {
        if (!(0, accessibility_util_1.canViewModule)(currentUser, 'customers') &&
            !(0, accessibility_util_1.canViewModule)(currentUser, 'companySettings')) {
            throw new common_1.ForbiddenException('You do not have permission to view customer labels.');
        }
    }
    ensureCanManageCustomerLabels(role) {
        if (role !== 'Admin') {
            throw new common_1.ForbiddenException('You do not have permission to manage customer labels.');
        }
    }
    ensureCanReadLocationLabels(currentUser) {
        if (!(0, accessibility_util_1.canViewModule)(currentUser, 'stockLocations') &&
            !(0, accessibility_util_1.canViewModule)(currentUser, 'companySettings')) {
            throw new common_1.ForbiddenException('You do not have permission to view location labels.');
        }
    }
    ensureCanManageLocationLabels(role) {
        if (role !== 'Admin') {
            throw new common_1.ForbiddenException('You do not have permission to manage location labels.');
        }
    }
    ensureCanManageCompanyLabels(role) {
        if (role !== 'Admin') {
            throw new common_1.ForbiddenException('Only admins can manage company labels.');
        }
    }
    addDaysIso(days) {
        const date = new Date();
        date.setDate(date.getDate() + days);
        return date.toISOString();
    }
};
exports.CompaniesService = CompaniesService;
exports.CompaniesService = CompaniesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(company_schema_1.Company.name)),
    __param(1, (0, mongoose_1.InjectModel)(customer_schema_1.Customer.name)),
    __param(2, (0, mongoose_1.InjectModel)(stock_location_schema_1.StockLocation.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        counters_service_1.CountersService])
], CompaniesService);
//# sourceMappingURL=companies.service.js.map