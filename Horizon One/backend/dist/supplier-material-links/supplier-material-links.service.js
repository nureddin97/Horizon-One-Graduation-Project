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
exports.SupplierMaterialLinksService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const activity_log_service_1 = require("../activity-log/activity-log.service");
const product_schema_1 = require("../products/schemas/product.schema");
const supplier_schema_1 = require("../suppliers/schemas/supplier.schema");
const supplier_material_link_schema_1 = require("./schemas/supplier-material-link.schema");
const counters_service_1 = require("../counters/counters.service");
const role_constants_1 = require("../auth/role.constants");
const company_constants_1 = require("../companies/company.constants");
const currency_constants_1 = require("../currency/currency.constants");
let SupplierMaterialLinksService = class SupplierMaterialLinksService {
    linkModel;
    supplierModel;
    itemModel;
    activityLogService;
    countersService;
    constructor(linkModel, supplierModel, itemModel, activityLogService, countersService) {
        this.linkModel = linkModel;
        this.supplierModel = supplierModel;
        this.itemModel = itemModel;
        this.activityLogService = activityLogService;
        this.countersService = countersService;
    }
    ensureCanAccess(role) {
        if (!(0, role_constants_1.hasRole)(role, role_constants_1.MANAGEMENT_ROLES)) {
            throw new common_1.ForbiddenException('You do not have permission to view material suppliers.');
        }
    }
    ensureCanManage(role) {
        if (!(0, role_constants_1.hasRole)(role, role_constants_1.MANAGEMENT_ROLES)) {
            throw new common_1.ForbiddenException('You do not have permission to manage material suppliers.');
        }
    }
    normalizeOptionalText(value) {
        return value?.trim() ?? '';
    }
    normalizeOptionalNumber(value) {
        if (value === null || value === undefined) {
            return null;
        }
        const normalizedValue = Number(value);
        if (!Number.isFinite(normalizedValue)) {
            return null;
        }
        return normalizedValue;
    }
    async getSupplierOrThrow(supplierId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const supplier = await this.supplierModel
            .findOne({ id: supplierId, companyId })
            .lean();
        if (!supplier) {
            throw new common_1.NotFoundException('Selected supplier was not found.');
        }
        return supplier;
    }
    async getMaterialOrThrow(materialItemId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const material = await this.itemModel
            .findOne({ id: materialItemId, companyId })
            .lean();
        if (!material) {
            throw new common_1.NotFoundException('Selected material was not found.');
        }
        if (material.itemType !== 'Material') {
            throw new common_1.BadRequestException('Supplier links can only be added to materials.');
        }
        return material;
    }
    async unsetPreferredForMaterial(materialItemId, companyId = company_constants_1.DEFAULT_COMPANY_ID, excludedLinkId) {
        await this.linkModel.updateMany({
            materialItemId,
            companyId,
            preferredSupplier: true,
            ...(excludedLinkId == null ? {} : { id: { $ne: excludedLinkId } }),
        }, {
            $set: { preferredSupplier: false, updatedAt: new Date().toISOString() },
        });
    }
    async ensureNoDuplicate(supplierId, materialItemId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const existingLink = await this.linkModel
            .findOne({ supplierId, materialItemId, companyId })
            .lean();
        if (existingLink) {
            throw new common_1.ConflictException('This supplier is already added for this material.');
        }
    }
    async enrichLinks(links) {
        const companyId = links[0]?.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const supplierIds = Array.from(new Set(links.map((link) => link.supplierId)));
        const materialIds = Array.from(new Set(links.map((link) => link.materialItemId)));
        const [suppliers, materials] = await Promise.all([
            this.supplierModel.find({ companyId, id: { $in: supplierIds } }).lean(),
            this.itemModel.find({ companyId, id: { $in: materialIds } }).lean(),
        ]);
        const supplierById = new Map(suppliers.map((supplier) => [supplier.id, supplier]));
        const materialById = new Map(materials.map((material) => [material.id, material]));
        return links.map((link) => {
            const supplier = supplierById.get(link.supplierId);
            const material = materialById.get(link.materialItemId);
            return {
                ...link,
                supplierName: supplier?.name ?? `Supplier #${link.supplierId}`,
                supplierStatus: supplier?.status ?? 'Unavailable',
                materialName: material?.name ?? `Material #${link.materialItemId}`,
                materialSku: material?.sku ?? '-',
                materialUnit: material?.unit ?? 'pcs',
            };
        });
    }
    async findAll(currentUser, filters = {}) {
        this.ensureCanAccess(currentUser.role);
        const query = {
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
        };
        if (filters.supplierId != null) {
            query.supplierId = filters.supplierId;
        }
        if (filters.materialItemId != null) {
            query.materialItemId = filters.materialItemId;
        }
        const links = await this.linkModel
            .find(query)
            .sort({ preferredSupplier: -1, id: 1 })
            .lean();
        return this.enrichLinks(links);
    }
    async findForMaterial(materialItemId, currentUser) {
        this.ensureCanAccess(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        await this.getMaterialOrThrow(materialItemId, companyId);
        return this.getLinksForMaterial(materialItemId, companyId);
    }
    async findForSupplier(supplierId, currentUser) {
        this.ensureCanAccess(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        await this.getSupplierOrThrow(supplierId, companyId);
        const links = await this.linkModel
            .find({ supplierId, companyId })
            .sort({ preferredSupplier: -1, id: 1 })
            .lean();
        return this.enrichLinks(links);
    }
    async create(createDto, currentUser) {
        this.ensureCanManage(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const [supplier, material] = await Promise.all([
            this.getSupplierOrThrow(createDto.supplierId, companyId),
            this.getMaterialOrThrow(createDto.materialItemId, companyId),
        ]);
        if (supplier.status !== 'Active') {
            throw new common_1.BadRequestException('Selected supplier is inactive.');
        }
        await this.ensureNoDuplicate(supplier.id, material.id, companyId);
        if (createDto.preferredSupplier) {
            await this.unsetPreferredForMaterial(material.id, companyId);
        }
        const lastLink = await this.linkModel.findOne().sort({ id: -1 }).lean();
        const nextId = await this.countersService.next('supplierMaterialLinks', lastLink?.id ?? 0);
        const now = new Date().toISOString();
        const link = new this.linkModel({
            id: nextId,
            companyId,
            supplierId: supplier.id,
            materialItemId: material.id,
            supplierItemCode: this.normalizeOptionalText(createDto.supplierItemCode),
            supplierItemName: this.normalizeOptionalText(createDto.supplierItemName),
            preferredSupplier: Boolean(createDto.preferredSupplier),
            defaultUnitPrice: this.normalizeOptionalNumber(createDto.defaultUnitPrice),
            defaultUnitPriceCurrency: (0, currency_constants_1.normalizeCurrency)(createDto.defaultUnitPriceCurrency, currency_constants_1.DEFAULT_CURRENCY),
            minimumOrderQuantity: this.normalizeOptionalNumber(createDto.minimumOrderQuantity),
            leadTimeDays: this.normalizeOptionalNumber(createDto.leadTimeDays),
            notes: this.normalizeOptionalText(createDto.notes),
            createdAt: now,
            updatedAt: now,
        });
        try {
            const savedLink = await link.save();
            await this.activityLogService.createActivity({
                actorUserId: currentUser.id,
                actorName: currentUser.name,
                actionType: 'supplierMaterialLink.created',
                title: 'Supplier added for material',
                message: `${supplier.name} was added as a supplier for ${material.name}.`,
                entityType: 'item',
                entityId: material.id,
                metadata: {
                    entityLabel: material.name,
                    supplierName: supplier.name,
                    preferredSupplier: savedLink.preferredSupplier,
                },
            });
            const [enrichedLink] = await this.enrichLinks([savedLink.toObject()]);
            return enrichedLink;
        }
        catch (error) {
            if (this.isDuplicateKeyError(error)) {
                throw new common_1.ConflictException('This supplier is already added for this material.');
            }
            throw error;
        }
    }
    async update(id, updateDto, currentUser) {
        this.ensureCanManage(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const existingLink = await this.linkModel.findOne({ id, companyId });
        if (!existingLink) {
            throw new common_1.NotFoundException('Material supplier was not found.');
        }
        const [supplier, material] = await Promise.all([
            this.getSupplierOrThrow(existingLink.supplierId, companyId),
            this.getMaterialOrThrow(existingLink.materialItemId, companyId),
        ]);
        const wasPreferred = existingLink.preferredSupplier;
        const previousDefaultUnitPrice = existingLink.defaultUnitPrice;
        if (updateDto.preferredSupplier === true) {
            await this.unsetPreferredForMaterial(existingLink.materialItemId, companyId, existingLink.id);
        }
        existingLink.supplierItemCode = this.normalizeOptionalText(updateDto.supplierItemCode);
        existingLink.supplierItemName = this.normalizeOptionalText(updateDto.supplierItemName);
        existingLink.preferredSupplier =
            updateDto.preferredSupplier ?? existingLink.preferredSupplier;
        existingLink.defaultUnitPrice = this.normalizeOptionalNumber(updateDto.defaultUnitPrice);
        existingLink.defaultUnitPriceCurrency = (0, currency_constants_1.normalizeCurrency)(updateDto.defaultUnitPriceCurrency, existingLink.defaultUnitPriceCurrency ?? currency_constants_1.DEFAULT_CURRENCY);
        existingLink.minimumOrderQuantity = this.normalizeOptionalNumber(updateDto.minimumOrderQuantity);
        existingLink.leadTimeDays = this.normalizeOptionalNumber(updateDto.leadTimeDays);
        existingLink.notes = this.normalizeOptionalText(updateDto.notes);
        existingLink.updatedAt = new Date().toISOString();
        const savedLink = await existingLink.save();
        const priceChanged = this.normalizeOptionalNumber(previousDefaultUnitPrice) !==
            savedLink.defaultUnitPrice;
        await this.activityLogService.createActivity({
            actorUserId: currentUser.id,
            actorName: currentUser.name,
            actionType: priceChanged
                ? 'supplierMaterialLink.priceChanged'
                : wasPreferred !== savedLink.preferredSupplier
                    ? 'supplierMaterialLink.preferredChanged'
                    : 'supplierMaterialLink.updated',
            title: priceChanged
                ? 'Supplier price changed'
                : wasPreferred !== savedLink.preferredSupplier
                    ? 'Preferred supplier changed'
                    : 'Material supplier updated',
            message: priceChanged
                ? `${supplier.name} usual price for ${material.name} changed.`
                : wasPreferred !== savedLink.preferredSupplier
                    ? `${supplier.name} preference was updated for ${material.name}.`
                    : `${supplier.name} details were updated for ${material.name}.`,
            entityType: 'item',
            entityId: material.id,
            metadata: {
                entityLabel: material.name,
                supplierName: supplier.name,
                preferredSupplier: savedLink.preferredSupplier,
                previousDefaultUnitPrice,
                defaultUnitPrice: savedLink.defaultUnitPrice,
                defaultUnitPriceCurrency: savedLink.defaultUnitPriceCurrency,
            },
        });
        const [enrichedLink] = await this.enrichLinks([savedLink.toObject()]);
        return enrichedLink;
    }
    async remove(id, currentUser) {
        this.ensureCanManage(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const deletedLink = await this.linkModel
            .findOneAndDelete({ id, companyId })
            .lean();
        if (!deletedLink) {
            throw new common_1.NotFoundException('Material supplier was not found.');
        }
        const [supplier, material] = await Promise.all([
            this.getSupplierOrThrow(deletedLink.supplierId, companyId),
            this.getMaterialOrThrow(deletedLink.materialItemId, companyId),
        ]);
        await this.activityLogService.createActivity({
            actorUserId: currentUser.id,
            actorName: currentUser.name,
            actionType: 'supplierMaterialLink.deleted',
            title: 'Supplier removed from material',
            message: `${supplier.name} was removed from ${material.name}.`,
            entityType: 'item',
            entityId: material.id,
            metadata: {
                entityLabel: material.name,
                supplierName: supplier.name,
            },
        });
        return { message: 'Supplier removed from this material.' };
    }
    async getLinksForMaterial(materialItemId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const links = await this.linkModel
            .find({ materialItemId, companyId })
            .sort({ preferredSupplier: -1, id: 1 })
            .lean();
        return this.enrichLinks(links);
    }
    async getLinksForSupplier(supplierId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const links = await this.linkModel
            .find({ supplierId, companyId })
            .sort({ preferredSupplier: -1, id: 1 })
            .lean();
        return this.enrichLinks(links);
    }
    async getSupplierOptionsByMaterialIds(materialItemIds, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const uniqueMaterialIds = Array.from(new Set(materialItemIds.filter((materialItemId) => Number.isInteger(materialItemId) && materialItemId > 0)));
        if (uniqueMaterialIds.length === 0) {
            return new Map();
        }
        const links = await this.linkModel
            .find({ companyId, materialItemId: { $in: uniqueMaterialIds } })
            .sort({ preferredSupplier: -1, id: 1 })
            .lean();
        const enrichedLinks = await this.enrichLinks(links);
        const linksByMaterialId = new Map();
        for (const link of enrichedLinks) {
            const materialLinks = linksByMaterialId.get(link.materialItemId) ?? [];
            materialLinks.push(link);
            linksByMaterialId.set(link.materialItemId, materialLinks);
        }
        return linksByMaterialId;
    }
    isDuplicateKeyError(error) {
        return (typeof error === 'object' &&
            error !== null &&
            'code' in error &&
            error.code === 11000);
    }
};
exports.SupplierMaterialLinksService = SupplierMaterialLinksService;
exports.SupplierMaterialLinksService = SupplierMaterialLinksService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(supplier_material_link_schema_1.SupplierMaterialLink.name)),
    __param(1, (0, mongoose_1.InjectModel)(supplier_schema_1.Supplier.name)),
    __param(2, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        activity_log_service_1.ActivityLogService,
        counters_service_1.CountersService])
], SupplierMaterialLinksService);
//# sourceMappingURL=supplier-material-links.service.js.map