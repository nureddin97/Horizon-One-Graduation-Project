import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CountersService } from '../counters/counters.service';
import { User } from '../users/schemas/user.schema';
import { Customer } from '../customers/schemas/customer.schema';
import { StockLocation } from '../stock-locations/schemas/stock-location.schema';
import {
  ACTIVE_COMPANY_STATUSES,
  DEFAULT_COMPANY_ID,
  DEFAULT_COMPANY_NAME,
  DEFAULT_COMPANY_SLUG,
  DEFAULT_COMPANY_STATUS,
  DEFAULT_SUBSCRIPTION_PLAN,
  DEFAULT_SUBSCRIPTION_STATUS,
} from './company.constants';
import { UpdateCompanyDto } from './dto/update-company.dto';
import {
  CreateCustomerLabelDto,
  CreateLocationLabelDto,
} from './dto/customer-label.dto';
import { Company } from './schemas/company.schema';
import {
  DEFAULT_CURRENCY,
  normalizeCurrency,
} from '../currency/currency.constants';
import {
  assertCanEditModule,
  assertCanViewModule,
  canViewModule,
} from '../accessibility/accessibility.util';

@Injectable()
export class CompaniesService implements OnModuleInit {
  private readonly defaultCustomerLabelColor = '#1d4ed8';
  private readonly defaultLocationLabelColor = '#0f766e';

  constructor(
    @InjectModel(Company.name)
    private readonly companyModel: Model<Company>,
    @InjectModel(Customer.name)
    private readonly customerModel: Model<Customer>,
    @InjectModel(StockLocation.name)
    private readonly stockLocationModel: Model<StockLocation>,
    private readonly countersService: CountersService,
  ) {}

  async onModuleInit() {
    await this.ensureDefaultCompany();
  }

  async ensureDefaultCompany(): Promise<Company> {
    const existingCompany = await this.companyModel
      .findOne({ id: DEFAULT_COMPANY_ID })
      .lean();

    if (existingCompany) {
      if (!existingCompany.baseCurrency) {
        await this.companyModel.updateOne(
          { id: existingCompany.id },
          { $set: { baseCurrency: DEFAULT_CURRENCY } },
        );
        return { ...existingCompany, baseCurrency: DEFAULT_CURRENCY };
      }

      return existingCompany;
    }

    const now = new Date().toISOString();
    const defaultCompany = await this.companyModel.create({
      id: DEFAULT_COMPANY_ID,
      name: DEFAULT_COMPANY_NAME,
      slug: DEFAULT_COMPANY_SLUG,
      baseCurrency: DEFAULT_CURRENCY,
      status: DEFAULT_COMPANY_STATUS,
      subscriptionPlan: DEFAULT_SUBSCRIPTION_PLAN,
      subscriptionStatus: DEFAULT_SUBSCRIPTION_STATUS,
      trialEndsAt: this.addDaysIso(30),
      subscriptionEndsAt: null,
      createdAt: now,
      createdByUserId: null,
      settings: {},
    });

    return defaultCompany.toObject();
  }

  async createForSignup(companyName: string): Promise<Company> {
    const name = companyName.trim();

    if (!name) {
      throw new BadRequestException('Company name is required.');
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
    const id = await this.countersService.next(
      'companies',
      lastCompany?.id ?? DEFAULT_COMPANY_ID,
    );
    const now = new Date().toISOString();
    const company = await this.companyModel.create({
      id,
      name,
      slug,
      baseCurrency: DEFAULT_CURRENCY,
      status: DEFAULT_COMPANY_STATUS,
      subscriptionPlan: DEFAULT_SUBSCRIPTION_PLAN,
      subscriptionStatus: DEFAULT_SUBSCRIPTION_STATUS,
      trialEndsAt: this.addDaysIso(30),
      subscriptionEndsAt: null,
      createdAt: now,
      createdByUserId: null,
      settings: {},
    });

    return company.toObject();
  }

  async setCreatedByUser(companyId: number, userId: number): Promise<void> {
    await this.companyModel.updateOne(
      { id: companyId },
      { $set: { createdByUserId: userId } },
    );
  }

  async getCurrentCompany(
    currentUser: Pick<User, 'companyId'>,
  ): Promise<Company> {
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const company = await this.companyModel.findOne({ id: companyId }).lean();

    if (!company) {
      throw new NotFoundException('Company not found.');
    }

    if (!company.baseCurrency) {
      await this.companyModel.updateOne(
        { id: company.id },
        { $set: { baseCurrency: DEFAULT_CURRENCY } },
      );

      return { ...company, baseCurrency: DEFAULT_CURRENCY };
    }

    return company;
  }

  async updateCurrentCompany(
    currentUser: User,
    updateCompanyDto: UpdateCompanyDto,
  ): Promise<Company> {
    assertCanEditModule(currentUser, 'companySettings');

    if (currentUser.role !== 'Admin') {
      throw new ForbiddenException(
        'You do not have permission to update company settings.',
      );
    }

    const name = updateCompanyDto.name.trim();

    if (!name) {
      throw new BadRequestException('Company name is required.');
    }

    const slug = updateCompanyDto.slug
      ? this.slugify(updateCompanyDto.slug)
      : this.slugify(name);
    const duplicateCompany = await this.companyModel
      .findOne({
        slug,
        id: { $ne: currentUser.companyId ?? DEFAULT_COMPANY_ID },
      })
      .lean();

    if (duplicateCompany) {
      throw new BadRequestException('This workspace code is already in use.');
    }

    const baseCurrency = normalizeCurrency(
      updateCompanyDto.baseCurrency,
      DEFAULT_CURRENCY,
    );

    const updatedCompany = await this.companyModel.findOneAndUpdate(
      { id: currentUser.companyId ?? DEFAULT_COMPANY_ID },
      { $set: { name, slug, baseCurrency } },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updatedCompany) {
      throw new NotFoundException('Company not found.');
    }

    return updatedCompany;
  }

  async getCustomerLabels(currentUser: User) {
    this.ensureCanReadCustomerLabels(currentUser);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const company = await this.companyModel.findOne({ id: companyId }).lean();

    if (!company) {
      throw new NotFoundException('Company not found.');
    }

    const configuredLabels = this.getConfiguredCustomerLabels(company);
    const existingCustomerLabels = await this.customerModel.distinct('labels', {
      companyId,
    });
    const labelsByName = new Map(
      configuredLabels.map((label) => [label.label, { ...label, legacy: false }]),
    );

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

    const labels = await Promise.all(
      Array.from(labelsByName.values()).map(async (label) => ({
        ...label,
        usageCount: await this.customerModel.countDocuments({
          companyId,
          labels: label.label,
        }),
      })),
    );

    return labels.sort((left, right) => left.label.localeCompare(right.label));
  }

  async createCustomerLabel(
    currentUser: User,
    dto: CreateCustomerLabelDto,
  ) {
    this.ensureCanManageCompanyLabels(currentUser.role);
    this.ensureCanManageCustomerLabels(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const label = dto.label.trim();

    if (!label) {
      throw new BadRequestException('Customer label is required.');
    }

    const color = this.normalizeColor(dto.color);
    const company = await this.companyModel.findOne({ id: companyId }).lean();

    if (!company) {
      throw new NotFoundException('Company not found.');
    }

    const labels = this.getConfiguredCustomerLabels(company);
    const existing = labels.find(
      (item) => item.label.toLowerCase() === label.toLowerCase(),
    );

    if (existing) {
      existing.color = color;
    } else {
      labels.push({ label, color });
    }

    await this.companyModel.updateOne(
      { id: companyId },
      { $set: { 'settings.customerLabels': labels } },
    );

    return this.getCustomerLabels(currentUser);
  }

  async deleteCustomerLabel(
    currentUser: User,
    labelParam: string,
    removeFromCustomers: boolean,
  ) {
    this.ensureCanManageCompanyLabels(currentUser.role);
    this.ensureCanManageCustomerLabels(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const label = decodeURIComponent(labelParam).trim();

    if (!label) {
      throw new BadRequestException('Customer label is required.');
    }

    const usageCount = await this.customerModel.countDocuments({
      companyId,
      labels: label,
    });

    if (usageCount > 0 && !removeFromCustomers) {
      throw new BadRequestException(
        `This label is used by ${usageCount} customer(s). Confirm removal from customers first.`,
      );
    }

    const company = await this.companyModel.findOne({ id: companyId }).lean();

    if (!company) {
      throw new NotFoundException('Company not found.');
    }

    const labels = this
      .getConfiguredCustomerLabels(company)
      .filter((item) => item.label !== label);

    if (usageCount > 0) {
      await this.customerModel.updateMany(
        { companyId, labels: label },
        { $pull: { labels: label } },
      );
    }

    await this.companyModel.updateOne(
      { id: companyId },
      { $set: { 'settings.customerLabels': labels } },
    );

    return this.getCustomerLabels(currentUser);
  }

  async getLocationLabels(currentUser: User) {
    this.ensureCanReadLocationLabels(currentUser);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const company = await this.companyModel.findOne({ id: companyId }).lean();

    if (!company) {
      throw new NotFoundException('Company not found.');
    }

    const configuredLabels = this.getConfiguredLocationLabels(company, companyId);
    const existingLocationLabels = await this.stockLocationModel.distinct(
      'labels',
      { companyId },
    );
    const labelsByName = new Map(
      configuredLabels.map((label) => [label.label, { ...label, legacy: false }]),
    );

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

    const labels = await Promise.all(
      Array.from(labelsByName.values()).map(async (label) => ({
        ...label,
        usageCount: await this.stockLocationModel.countDocuments({
          companyId,
          labels: label.label,
        }),
      })),
    );

    return labels.sort((left, right) => left.label.localeCompare(right.label));
  }

  async createLocationLabel(
    currentUser: User,
    dto: CreateLocationLabelDto,
  ) {
    this.ensureCanManageCompanyLabels(currentUser.role);
    this.ensureCanManageLocationLabels(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const label = dto.label.trim();

    if (!label) {
      throw new BadRequestException('Location label is required.');
    }

    const color = this.normalizeLocationColor(dto.color);
    const company = await this.companyModel.findOne({ id: companyId }).lean();

    if (!company) {
      throw new NotFoundException('Company not found.');
    }

    const now = new Date().toISOString();
    const labels = this.getConfiguredLocationLabels(company, companyId);
    const existing = labels.find(
      (item) => item.label.toLowerCase() === label.toLowerCase(),
    );

    if (existing) {
      existing.color = color;
      existing.updatedAt = now;
    } else {
      labels.push({
        id: this.getNextLocationLabelId(labels),
        companyId,
        label,
        color,
        createdAt: now,
        updatedAt: now,
      });
    }

    await this.companyModel.updateOne(
      { id: companyId },
      { $set: { 'settings.locationLabels': labels } },
    );

    return this.getLocationLabels(currentUser);
  }

  async deleteLocationLabel(
    currentUser: User,
    labelParam: string,
    removeFromLocations: boolean,
  ) {
    this.ensureCanManageCompanyLabels(currentUser.role);
    this.ensureCanManageLocationLabels(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const label = decodeURIComponent(labelParam).trim();

    if (!label) {
      throw new BadRequestException('Location label is required.');
    }

    const usageCount = await this.stockLocationModel.countDocuments({
      companyId,
      labels: label,
    });

    if (usageCount > 0 && !removeFromLocations) {
      throw new BadRequestException(
        `This label is used by ${usageCount} location(s). Confirm removal from locations first.`,
      );
    }

    const company = await this.companyModel.findOne({ id: companyId }).lean();

    if (!company) {
      throw new NotFoundException('Company not found.');
    }

    const labels = this
      .getConfiguredLocationLabels(company, companyId)
      .filter((item) => item.label !== label);

    if (usageCount > 0) {
      await this.stockLocationModel.updateMany(
        { companyId, labels: label },
        { $pull: { labels: label } },
      );
    }

    await this.companyModel.updateOne(
      { id: companyId },
      { $set: { 'settings.locationLabels': labels } },
    );

    return this.getLocationLabels(currentUser);
  }

  isCompanyUsable(company: Company): boolean {
    return (
      ACTIVE_COMPANY_STATUSES.includes(company.status) &&
      ACTIVE_COMPANY_STATUSES.includes(company.subscriptionStatus)
    );
  }

  private slugify(value: string): string {
    const slug = value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    return slug || `workspace-${Date.now().toString(36)}`;
  }

  private getConfiguredCustomerLabels(company: Company) {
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

        const label = String((item as { label?: unknown }).label ?? '').trim();
        const color = this.normalizeColor(
          String((item as { color?: unknown }).color ?? ''),
        );

        return label ? { label, color } : null;
      })
      .filter((item): item is { label: string; color: string } => !!item);
  }

  private normalizeColor(color?: string): string {
    const value = color?.trim() || this.defaultCustomerLabelColor;
    return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value)
      ? value
      : this.defaultCustomerLabelColor;
  }

  private getConfiguredLocationLabels(company: Company, companyId: number) {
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

        const raw = item as {
          id?: unknown;
          companyId?: unknown;
          label?: unknown;
          color?: unknown;
          createdAt?: unknown;
          updatedAt?: unknown;
        };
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
      .filter(
        (
          item,
        ): item is {
          id: number;
          companyId: number;
          label: string;
          color: string;
          createdAt: string;
          updatedAt: string;
        } => !!item,
      );
  }

  private normalizeLocationColor(color?: string): string {
    const value = color?.trim() || this.defaultLocationLabelColor;
    return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value)
      ? value
      : this.defaultLocationLabelColor;
  }

  private getNextLocationLabelId(
    labels: Array<{ id: number }>,
  ): number {
    return labels.reduce((max, label) => Math.max(max, label.id), 0) + 1;
  }

  private stableLabelId(label: string): number {
    return (
      Array.from(label).reduce(
        (hash, char) => (hash * 31 + char.charCodeAt(0)) % 100000,
        17,
      ) + 100000
    );
  }

  private ensureCanReadCustomerLabels(currentUser: User): void {
    if (
      !canViewModule(currentUser, 'customers') &&
      !canViewModule(currentUser, 'companySettings')
    ) {
      throw new ForbiddenException(
        'You do not have permission to view customer labels.',
      );
    }
  }

  private ensureCanManageCustomerLabels(role: string): void {
    if (role !== 'Admin') {
      throw new ForbiddenException(
        'You do not have permission to manage customer labels.',
      );
    }
  }

  private ensureCanReadLocationLabels(currentUser: User): void {
    if (
      !canViewModule(currentUser, 'stockLocations') &&
      !canViewModule(currentUser, 'companySettings')
    ) {
      throw new ForbiddenException(
        'You do not have permission to view location labels.',
      );
    }
  }

  private ensureCanManageLocationLabels(role: string): void {
    if (role !== 'Admin') {
      throw new ForbiddenException(
        'You do not have permission to manage location labels.',
      );
    }
  }

  private ensureCanManageCompanyLabels(role: string): void {
    if (role !== 'Admin') {
      throw new ForbiddenException(
        'Only admins can manage company labels.',
      );
    }
  }

  private addDaysIso(days: number): string {
    const date = new Date();
    date.setDate(date.getDate() + days);

    return date.toISOString();
  }
}
