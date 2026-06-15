import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { Product } from '../products/schemas/product.schema';
import { Supplier } from '../suppliers/schemas/supplier.schema';
import { User } from '../users/schemas/user.schema';
import { CreateSupplierMaterialLinkDto } from './dto/create-supplier-material-link.dto';
import { UpdateSupplierMaterialLinkDto } from './dto/update-supplier-material-link.dto';
import {
  SupplierMaterialLink,
  SupplierMaterialLinkDocument,
} from './schemas/supplier-material-link.schema';
import { CountersService } from '../counters/counters.service';
import { MANAGEMENT_ROLES, hasRole } from '../auth/role.constants';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import {
  DEFAULT_CURRENCY,
  normalizeCurrency,
} from '../currency/currency.constants';

export type SupplierMaterialLinkView = SupplierMaterialLink & {
  supplierName: string;
  supplierStatus: string;
  materialName: string;
  materialSku: string;
  materialUnit: string;
};

@Injectable()
export class SupplierMaterialLinksService {
  constructor(
    @InjectModel(SupplierMaterialLink.name)
    private readonly linkModel: Model<SupplierMaterialLinkDocument>,
    @InjectModel(Supplier.name)
    private readonly supplierModel: Model<Supplier>,
    @InjectModel(Product.name)
    private readonly itemModel: Model<Product>,
    private readonly activityLogService: ActivityLogService,
    private readonly countersService: CountersService,
  ) {}

  private ensureCanAccess(role: string): void {
    if (!hasRole(role, MANAGEMENT_ROLES)) {
      throw new ForbiddenException(
        'You do not have permission to view material suppliers.',
      );
    }
  }

  private ensureCanManage(role: string): void {
    if (!hasRole(role, MANAGEMENT_ROLES)) {
      throw new ForbiddenException(
        'You do not have permission to manage material suppliers.',
      );
    }
  }

  private normalizeOptionalText(value: string | undefined): string {
    return value?.trim() ?? '';
  }

  private normalizeOptionalNumber(
    value: number | null | undefined,
  ): number | null {
    if (value === null || value === undefined) {
      return null;
    }

    const normalizedValue = Number(value);

    if (!Number.isFinite(normalizedValue)) {
      return null;
    }

    return normalizedValue;
  }

  private async getSupplierOrThrow(
    supplierId: number,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<Supplier> {
    const supplier = await this.supplierModel
      .findOne({ id: supplierId, companyId })
      .lean();

    if (!supplier) {
      throw new NotFoundException('Selected supplier was not found.');
    }

    return supplier;
  }

  private async getMaterialOrThrow(
    materialItemId: number,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<Product> {
    const material = await this.itemModel
      .findOne({ id: materialItemId, companyId })
      .lean();

    if (!material) {
      throw new NotFoundException('Selected material was not found.');
    }

    if (material.itemType !== 'Material') {
      throw new BadRequestException(
        'Supplier links can only be added to materials.',
      );
    }

    return material;
  }

  private async unsetPreferredForMaterial(
    materialItemId: number,
    companyId = DEFAULT_COMPANY_ID,
    excludedLinkId?: number,
  ): Promise<void> {
    await this.linkModel.updateMany(
      {
        materialItemId,
        companyId,
        preferredSupplier: true,
        ...(excludedLinkId == null ? {} : { id: { $ne: excludedLinkId } }),
      },
      {
        $set: { preferredSupplier: false, updatedAt: new Date().toISOString() },
      },
    );
  }

  private async ensureNoDuplicate(
    supplierId: number,
    materialItemId: number,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
    const existingLink = await this.linkModel
      .findOne({ supplierId, materialItemId, companyId })
      .lean();

    if (existingLink) {
      throw new ConflictException(
        'This supplier is already added for this material.',
      );
    }
  }

  private async enrichLinks(
    links: SupplierMaterialLink[],
  ): Promise<SupplierMaterialLinkView[]> {
    const companyId = links[0]?.companyId ?? DEFAULT_COMPANY_ID;
    const supplierIds = Array.from(
      new Set(links.map((link) => link.supplierId)),
    );
    const materialIds = Array.from(
      new Set(links.map((link) => link.materialItemId)),
    );
    const [suppliers, materials] = await Promise.all([
      this.supplierModel.find({ companyId, id: { $in: supplierIds } }).lean(),
      this.itemModel.find({ companyId, id: { $in: materialIds } }).lean(),
    ]);
    const supplierById = new Map(
      suppliers.map((supplier) => [supplier.id, supplier]),
    );
    const materialById = new Map(
      materials.map((material) => [material.id, material]),
    );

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

  async findAll(
    currentUser: User,
    filters: { supplierId?: number; materialItemId?: number } = {},
  ) {
    this.ensureCanAccess(currentUser.role);

    const query: Record<string, unknown> = {
      companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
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

  async findForMaterial(materialItemId: number, currentUser: User) {
    this.ensureCanAccess(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    await this.getMaterialOrThrow(materialItemId, companyId);

    return this.getLinksForMaterial(materialItemId, companyId);
  }

  async findForSupplier(supplierId: number, currentUser: User) {
    this.ensureCanAccess(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    await this.getSupplierOrThrow(supplierId, companyId);

    const links = await this.linkModel
      .find({ supplierId, companyId })
      .sort({ preferredSupplier: -1, id: 1 })
      .lean();

    return this.enrichLinks(links);
  }

  async create(createDto: CreateSupplierMaterialLinkDto, currentUser: User) {
    this.ensureCanManage(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;

    const [supplier, material] = await Promise.all([
      this.getSupplierOrThrow(createDto.supplierId, companyId),
      this.getMaterialOrThrow(createDto.materialItemId, companyId),
    ]);

    if (supplier.status !== 'Active') {
      throw new BadRequestException('Selected supplier is inactive.');
    }

    await this.ensureNoDuplicate(supplier.id, material.id, companyId);

    if (createDto.preferredSupplier) {
      await this.unsetPreferredForMaterial(material.id, companyId);
    }

    const lastLink = await this.linkModel.findOne().sort({ id: -1 }).lean();
    const nextId = await this.countersService.next(
      'supplierMaterialLinks',
      lastLink?.id ?? 0,
    );
    const now = new Date().toISOString();
    const link = new this.linkModel({
      id: nextId,
      companyId,
      supplierId: supplier.id,
      materialItemId: material.id,
      supplierItemCode: this.normalizeOptionalText(createDto.supplierItemCode),
      supplierItemName: this.normalizeOptionalText(createDto.supplierItemName),
      preferredSupplier: Boolean(createDto.preferredSupplier),
      defaultUnitPrice: this.normalizeOptionalNumber(
        createDto.defaultUnitPrice,
      ),
      defaultUnitPriceCurrency: normalizeCurrency(
        createDto.defaultUnitPriceCurrency,
        DEFAULT_CURRENCY,
      ),
      minimumOrderQuantity: this.normalizeOptionalNumber(
        createDto.minimumOrderQuantity,
      ),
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
    } catch (error: unknown) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException(
          'This supplier is already added for this material.',
        );
      }

      throw error;
    }
  }

  async update(
    id: number,
    updateDto: UpdateSupplierMaterialLinkDto,
    currentUser: User,
  ) {
    this.ensureCanManage(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;

    const existingLink = await this.linkModel.findOne({ id, companyId });

    if (!existingLink) {
      throw new NotFoundException('Material supplier was not found.');
    }

    const [supplier, material] = await Promise.all([
      this.getSupplierOrThrow(existingLink.supplierId, companyId),
      this.getMaterialOrThrow(existingLink.materialItemId, companyId),
    ]);
    const wasPreferred = existingLink.preferredSupplier;
    const previousDefaultUnitPrice = existingLink.defaultUnitPrice;

    if (updateDto.preferredSupplier === true) {
      await this.unsetPreferredForMaterial(
        existingLink.materialItemId,
        companyId,
        existingLink.id,
      );
    }

    existingLink.supplierItemCode = this.normalizeOptionalText(
      updateDto.supplierItemCode,
    );
    existingLink.supplierItemName = this.normalizeOptionalText(
      updateDto.supplierItemName,
    );
    existingLink.preferredSupplier =
      updateDto.preferredSupplier ?? existingLink.preferredSupplier;
    existingLink.defaultUnitPrice = this.normalizeOptionalNumber(
      updateDto.defaultUnitPrice,
    );
    existingLink.defaultUnitPriceCurrency = normalizeCurrency(
      updateDto.defaultUnitPriceCurrency,
      existingLink.defaultUnitPriceCurrency ?? DEFAULT_CURRENCY,
    );
    existingLink.minimumOrderQuantity = this.normalizeOptionalNumber(
      updateDto.minimumOrderQuantity,
    );
    existingLink.leadTimeDays = this.normalizeOptionalNumber(
      updateDto.leadTimeDays,
    );
    existingLink.notes = this.normalizeOptionalText(updateDto.notes);
    existingLink.updatedAt = new Date().toISOString();

    const savedLink = await existingLink.save();
    const priceChanged =
      this.normalizeOptionalNumber(previousDefaultUnitPrice) !==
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

  async remove(id: number, currentUser: User) {
    this.ensureCanManage(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;

    const deletedLink = await this.linkModel
      .findOneAndDelete({ id, companyId })
      .lean();

    if (!deletedLink) {
      throw new NotFoundException('Material supplier was not found.');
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

  async getLinksForMaterial(
    materialItemId: number,
    companyId = DEFAULT_COMPANY_ID,
  ) {
    const links = await this.linkModel
      .find({ materialItemId, companyId })
      .sort({ preferredSupplier: -1, id: 1 })
      .lean();

    return this.enrichLinks(links);
  }

  async getLinksForSupplier(
    supplierId: number,
    companyId = DEFAULT_COMPANY_ID,
  ) {
    const links = await this.linkModel
      .find({ supplierId, companyId })
      .sort({ preferredSupplier: -1, id: 1 })
      .lean();

    return this.enrichLinks(links);
  }

  async getSupplierOptionsByMaterialIds(
    materialItemIds: number[],
    companyId = DEFAULT_COMPANY_ID,
  ) {
    const uniqueMaterialIds = Array.from(
      new Set(
        materialItemIds.filter(
          (materialItemId) =>
            Number.isInteger(materialItemId) && materialItemId > 0,
        ),
      ),
    );

    if (uniqueMaterialIds.length === 0) {
      return new Map<number, SupplierMaterialLinkView[]>();
    }

    const links = await this.linkModel
      .find({ companyId, materialItemId: { $in: uniqueMaterialIds } })
      .sort({ preferredSupplier: -1, id: 1 })
      .lean();
    const enrichedLinks = await this.enrichLinks(links);
    const linksByMaterialId = new Map<number, SupplierMaterialLinkView[]>();

    for (const link of enrichedLinks) {
      const materialLinks = linksByMaterialId.get(link.materialItemId) ?? [];
      materialLinks.push(link);
      linksByMaterialId.set(link.materialItemId, materialLinks);
    }

    return linksByMaterialId;
  }

  private isDuplicateKeyError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: unknown }).code === 11000
    );
  }
}
