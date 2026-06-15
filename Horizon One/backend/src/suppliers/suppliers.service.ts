import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { Supplier } from './schemas/supplier.schema';
import { User } from '../users/schemas/user.schema';
import {
  PurchaseOrder,
  PurchaseOrderStatus,
} from '../purchase-orders/schemas/purchase-order.schema';
import { Product } from '../products/schemas/product.schema';
import { SupplierMaterialLink } from '../supplier-material-links/schemas/supplier-material-link.schema';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { CountersService } from '../counters/counters.service';
import { MANAGEMENT_ROLES, hasRole } from '../auth/role.constants';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import { ExchangeRatesService } from '../exchange-rates/exchange-rates.service';
import { normalizeCurrency, roundMoney } from '../currency/currency.constants';
import {
  assertCanEditModule,
  assertCanViewModule,
} from '../accessibility/accessibility.util';

type MoneyTotal = {
  currency: string;
  amount: number;
};

type SupplierAnalytics = {
  totalPurchaseOrders: number;
  purchaseOrdersByStatus: Record<PurchaseOrderStatus, number>;
  totalOrderedByCurrency: MoneyTotal[];
  totalReceivedByCurrency: MoneyTotal[];
  baseCurrency: string;
  orderedBaseCurrencyAmount: number | null;
  receivedBaseCurrencyAmount: number | null;
  missingExchangeRates: Array<{ fromCurrency: string; toCurrency: string }>;
  openPurchaseOrders: number;
  pendingApprovalPurchaseOrders: number;
  receivedPurchaseOrders: number;
  rejectedOrCancelledPurchaseOrders: number;
  lastPurchaseOrderDate: string | null;
  lastReceivedDate: string | null;
  linkedMaterialCount: number;
  preferredMaterialCount: number;
  averageLeadTimeDays: number | null;
  onTimeReceivedCount: number;
  lateReceivedCount: number;
  averageDelayDays: number | null;
  performanceLabel: string;
  recentPurchaseOrders: Array<{
    id: number;
    purchaseOrderNumber: string;
    status: string;
    orderDate: string;
    expectedDate?: string;
    receivedAt?: string | null;
    totalAmount: number;
    currency?: string;
  }>;
  linkedMaterials: Array<{
    materialItemId: number;
    materialName: string;
    materialSku: string;
    materialUnit: string;
    defaultUnitPrice?: number | null;
    defaultUnitPriceCurrency?: string;
    minimumOrderQuantity?: number | null;
    leadTimeDays?: number | null;
    preferredSupplier: boolean;
  }>;
};

@Injectable()
export class SuppliersService implements OnModuleInit {
  constructor(
    @InjectModel(Supplier.name)
    private readonly supplierModel: Model<Supplier>,
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    @InjectModel(PurchaseOrder.name)
    private readonly purchaseOrderModel: Model<PurchaseOrder>,
    @InjectModel(Product.name)
    private readonly itemModel: Model<Product>,
    @InjectModel(SupplierMaterialLink.name)
    private readonly supplierMaterialLinkModel: Model<SupplierMaterialLink>,
    private readonly activityLogService: ActivityLogService,
    private readonly countersService: CountersService,
    private readonly exchangeRatesService: ExchangeRatesService,
  ) {}

  async onModuleInit() {
    const users = await this.userModel.find().lean();
    const defaultOwner =
      users.find((user) => ['Admin', 'Manager'].includes(user.role)) ??
      users[0] ??
      null;

    if (defaultOwner) {
      await this.supplierModel.updateMany(
        {
          $or: [
            { createdByUserId: { $exists: false } },
            { createdByUserId: null },
            { createdByUserId: 0 },
          ],
        },
        { $set: { createdByUserId: defaultOwner.id } },
      );
    }

    await this.supplierModel.updateMany(
      { contactPerson: { $exists: false } },
      { $set: { contactPerson: '' } },
    );
    await this.supplierModel.updateMany(
      { email: { $exists: false } },
      { $set: { email: '' } },
    );
    await this.supplierModel.updateMany(
      { phone: { $exists: false } },
      { $set: { phone: '' } },
    );
    await this.supplierModel.updateMany(
      { address: { $exists: false } },
      { $set: { address: '' } },
    );
    await this.supplierModel.updateMany(
      { notes: { $exists: false } },
      { $set: { notes: '' } },
    );
    await this.supplierModel.updateMany(
      {
        $or: [{ status: { $exists: false } }, { status: null }, { status: '' }],
      },
      { $set: { status: 'Active' } },
    );

    const count = await this.supplierModel.countDocuments();

    if (count === 0) {
      await this.supplierModel.insertMany([
        {
          id: 1,
          companyId: DEFAULT_COMPANY_ID,
          name: 'Atlas Textiles',
          contactPerson: 'Mina Hassan',
          email: 'mina@atlas-textiles.example',
          phone: '+90 555 410 1100',
          address: 'Istanbul Textile Market',
          notes: 'Main fabric supplier.',
          status: 'Active',
          createdByUserId: defaultOwner?.id ?? 1,
        },
        {
          id: 2,
          companyId: DEFAULT_COMPANY_ID,
          name: 'North Metal Works',
          contactPerson: 'Can Yilmaz',
          email: 'sales@northmetal.example',
          phone: '+90 555 420 2200',
          address: 'Bursa Industrial Zone',
          notes: 'Fast turnaround on hardware items.',
          status: 'Active',
          createdByUserId: defaultOwner?.id ?? 1,
        },
      ]);
    }
  }

  private async getCurrentUserOrThrow(
    currentUserIdHeader: string,
  ): Promise<User> {
    const currentUserId = Number(currentUserIdHeader);

    if (!Number.isInteger(currentUserId) || currentUserId < 1) {
      throw new UnauthorizedException('No logged-in user found.');
    }

    const user = await this.userModel
      .findOne({ id: currentUserId, status: 'Active' })
      .lean();

    if (!user) {
      throw new UnauthorizedException(
        'Logged-in user was not found or is inactive.',
      );
    }

    return user;
  }

  private ensureCanAccessSuppliers(role: string): void {
    if (!hasRole(role, [...MANAGEMENT_ROLES, 'Worker'])) {
      throw new ForbiddenException(
        'You do not have permission to access suppliers.',
      );
    }
  }

  private ensureCanManageSuppliers(role: string): void {
    if (!hasRole(role, MANAGEMENT_ROLES)) {
      throw new ForbiddenException(
        'You do not have permission to manage suppliers.',
      );
    }
  }

  private normalizeSupplierData(input: CreateSupplierDto) {
    const name = input.name.trim();

    if (!name) {
      throw new BadRequestException('Supplier name is required.');
    }

    return {
      name,
      contactPerson: input.contactPerson?.trim() ?? '',
      email: input.email?.trim() ?? '',
      phone: input.phone?.trim() ?? '',
      address: input.address?.trim() ?? '',
      notes: input.notes?.trim() ?? '',
      status: input.status?.trim() || 'Active',
    };
  }

  private async ensureUniqueName(
    name: string,
    companyId: number,
    excludedId?: number,
  ): Promise<void> {
    const existingSupplier = await this.supplierModel
      .findOne({
        name: {
          $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
          $options: 'i',
        },
        companyId,
        ...(excludedId == null ? {} : { id: { $ne: excludedId } }),
      })
      .lean();

    if (existingSupplier) {
      throw new ConflictException('A supplier with this name already exists.');
    }
  }

  private createEmptyStatusCounts(): Record<PurchaseOrderStatus, number> {
    return {
      Draft: 0,
      'Pending Approval': 0,
      Approved: 0,
      Rejected: 0,
      Ordered: 0,
      'Partially Received': 0,
      Received: 0,
      Cancelled: 0,
    };
  }

  private addMoneyTotal(
    totals: Map<string, number>,
    amount: number,
    currency?: string | null,
  ): void {
    const normalizedCurrency = normalizeCurrency(currency);
    totals.set(
      normalizedCurrency,
      roundMoney((totals.get(normalizedCurrency) ?? 0) + Number(amount ?? 0)),
    );
  }

  private toMoneyTotals(totals: Map<string, number>): MoneyTotal[] {
    return Array.from(totals.entries())
      .map(([currency, amount]) => ({ currency, amount: roundMoney(amount) }))
      .sort((left, right) => left.currency.localeCompare(right.currency));
  }

  private getDaysBetween(start: string, end: string): number | null {
    const startDate = new Date(start);
    const endDate = new Date(end);

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      return null;
    }

    return Math.ceil(
      (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24),
    );
  }

  private async convertTotalsToBase(
    companyId: number,
    totals: MoneyTotal[],
    baseCurrency: string,
  ): Promise<{
    amount: number | null;
    missingExchangeRates: Array<{ fromCurrency: string; toCurrency: string }>;
  }> {
    let convertedTotal = 0;
    const missingExchangeRateMap = new Map<string, { fromCurrency: string; toCurrency: string }>();

    for (const total of totals) {
      const conversion = await this.exchangeRatesService.convertAmount(
        companyId,
        total.amount,
        total.currency,
        baseCurrency,
      );

      if (conversion.rateMissing || conversion.convertedAmount == null) {
        const key = `${conversion.fromCurrency}-${conversion.toCurrency}`;
        missingExchangeRateMap.set(key, {
          fromCurrency: conversion.fromCurrency,
          toCurrency: conversion.toCurrency,
        });
        continue;
      }

      convertedTotal += conversion.convertedAmount;
    }

    if (missingExchangeRateMap.size > 0) {
      return {
        amount: null,
        missingExchangeRates: Array.from(missingExchangeRateMap.values()),
      };
    }

    return {
      amount: roundMoney(convertedTotal),
      missingExchangeRates: [],
    };
  }

  private async buildAnalyticsForSupplier(
    supplier: Supplier,
    companyId: number,
  ): Promise<SupplierAnalytics> {
    const [purchaseOrders, supplierLinks, materials, baseCurrency] =
      await Promise.all([
        this.purchaseOrderModel
          .find({ companyId, supplierId: supplier.id })
          .sort({ orderDate: -1, id: -1 })
          .lean(),
        this.supplierMaterialLinkModel
          .find({ companyId, supplierId: supplier.id })
          .sort({ preferredSupplier: -1, materialItemId: 1 })
          .lean(),
        this.itemModel
          .find({ companyId, itemType: 'Material' })
          .select({ id: 1, name: 1, sku: 1, unit: 1 })
          .lean(),
        this.exchangeRatesService.getBaseCurrency(companyId),
      ]);
    const materialById = new Map(materials.map((material) => [material.id, material]));
    const statusCounts = this.createEmptyStatusCounts();
    const orderedTotals = new Map<string, number>();
    const receivedTotals = new Map<string, number>();
    const openStatuses = new Set<PurchaseOrderStatus>([
      'Draft',
      'Pending Approval',
      'Approved',
      'Ordered',
      'Partially Received',
    ]);
    let onTimeReceivedCount = 0;
    let lateReceivedCount = 0;
    let totalDelayDays = 0;

    for (const purchaseOrder of purchaseOrders) {
      statusCounts[purchaseOrder.status] = (statusCounts[purchaseOrder.status] ?? 0) + 1;

      if (!['Cancelled'].includes(purchaseOrder.status)) {
        this.addMoneyTotal(
          orderedTotals,
          purchaseOrder.totalAmount,
          purchaseOrder.currency ?? baseCurrency,
        );
      }

      const receivedAmount = purchaseOrder.lineItems.reduce((sum, lineItem) => {
        const quantity = Number(lineItem.quantity ?? 0);
        const receivedQuantity = Number(lineItem.receivedQuantity ?? 0);

        if (quantity <= 0 || receivedQuantity <= 0) {
          return sum;
        }

        const receivedRatio = Math.min(receivedQuantity / quantity, 1);
        return sum + Number(lineItem.lineTotal ?? 0) * receivedRatio;
      }, 0);

      if (receivedAmount > 0) {
        this.addMoneyTotal(
          receivedTotals,
          receivedAmount,
          purchaseOrder.currency ?? baseCurrency,
        );
      }

      if (purchaseOrder.receivedAt && purchaseOrder.expectedDate) {
        const delayDays = this.getDaysBetween(
          purchaseOrder.expectedDate,
          purchaseOrder.receivedAt,
        );

        if (delayDays != null && delayDays > 0) {
          lateReceivedCount += 1;
          totalDelayDays += delayDays;
        } else if (delayDays != null) {
          onTimeReceivedCount += 1;
        }
      }
    }

    const orderedByCurrency = this.toMoneyTotals(orderedTotals);
    const receivedByCurrency = this.toMoneyTotals(receivedTotals);
    const orderedBaseConversion = await this.convertTotalsToBase(
      companyId,
      orderedByCurrency,
      baseCurrency,
    );
    const receivedBaseConversion = await this.convertTotalsToBase(
      companyId,
      receivedByCurrency,
      baseCurrency,
    );
    const missingExchangeRateMap = new Map<string, { fromCurrency: string; toCurrency: string }>();

    for (const missingRate of [
      ...orderedBaseConversion.missingExchangeRates,
      ...receivedBaseConversion.missingExchangeRates,
    ]) {
      missingExchangeRateMap.set(
        `${missingRate.fromCurrency}-${missingRate.toCurrency}`,
        missingRate,
      );
    }

    const linkedMaterials = supplierLinks.map((link) => {
      const material = materialById.get(link.materialItemId);

      return {
        materialItemId: link.materialItemId,
        materialName: material?.name ?? link.supplierItemName ?? 'Material',
        materialSku: material?.sku ?? link.supplierItemCode ?? '-',
        materialUnit: material?.unit ?? 'pcs',
        defaultUnitPrice: link.defaultUnitPrice ?? null,
        defaultUnitPriceCurrency: normalizeCurrency(
          link.defaultUnitPriceCurrency,
          baseCurrency,
        ),
        minimumOrderQuantity: link.minimumOrderQuantity ?? null,
        leadTimeDays: link.leadTimeDays ?? null,
        preferredSupplier: !!link.preferredSupplier,
      };
    });
    const leadTimes = supplierLinks
      .map((link) => Number(link.leadTimeDays))
      .filter((value) => Number.isFinite(value) && value > 0);
    const pendingApprovalPurchaseOrders = statusCounts['Pending Approval'] ?? 0;
    const lateDeliveryCount = lateReceivedCount;

    return {
      totalPurchaseOrders: purchaseOrders.length,
      purchaseOrdersByStatus: statusCounts,
      totalOrderedByCurrency: orderedByCurrency,
      totalReceivedByCurrency: receivedByCurrency,
      baseCurrency,
      orderedBaseCurrencyAmount: orderedBaseConversion.amount,
      receivedBaseCurrencyAmount: receivedBaseConversion.amount,
      missingExchangeRates: Array.from(missingExchangeRateMap.values()),
      openPurchaseOrders: purchaseOrders.filter((purchaseOrder) =>
        openStatuses.has(purchaseOrder.status),
      ).length,
      pendingApprovalPurchaseOrders,
      receivedPurchaseOrders:
        statusCounts.Received + statusCounts['Partially Received'],
      rejectedOrCancelledPurchaseOrders:
        statusCounts.Rejected + statusCounts.Cancelled,
      lastPurchaseOrderDate: purchaseOrders[0]?.orderDate ?? null,
      lastReceivedDate:
        purchaseOrders
          .map((purchaseOrder) => purchaseOrder.receivedAt)
          .filter((value): value is string => !!value)
          .sort((left, right) => right.localeCompare(left))[0] ?? null,
      linkedMaterialCount: supplierLinks.length,
      preferredMaterialCount: supplierLinks.filter((link) => link.preferredSupplier)
        .length,
      averageLeadTimeDays:
        leadTimes.length === 0
          ? null
          : Math.round(
              (leadTimes.reduce((sum, value) => sum + value, 0) / leadTimes.length) *
                10,
            ) / 10,
      onTimeReceivedCount,
      lateReceivedCount,
      averageDelayDays:
        lateDeliveryCount === 0
          ? null
          : Math.round((totalDelayDays / lateDeliveryCount) * 10) / 10,
      performanceLabel:
        purchaseOrders.length === 0
          ? 'No purchases yet'
          : pendingApprovalPurchaseOrders > 0
            ? 'Has pending approvals'
            : lateDeliveryCount > 0
              ? 'Late deliveries'
              : 'Active supplier',
      recentPurchaseOrders: purchaseOrders.slice(0, 5).map((purchaseOrder) => ({
        id: purchaseOrder.id,
        purchaseOrderNumber: purchaseOrder.purchaseOrderNumber,
        status: purchaseOrder.status,
        orderDate: purchaseOrder.orderDate,
        expectedDate: purchaseOrder.expectedDate,
        receivedAt: purchaseOrder.receivedAt,
        totalAmount: purchaseOrder.totalAmount,
        currency: purchaseOrder.currency ?? baseCurrency,
      })),
      linkedMaterials,
    };
  }

  async findAll(currentUserIdHeader: string, search = '', status = 'All') {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanViewModule(currentUser, 'suppliers');
    this.ensureCanAccessSuppliers(currentUser.role);

    const query: Record<string, unknown> = {
      companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
    };
    const trimmedSearch = search.trim();

    if (status && status !== 'All') {
      query.status = status;
    }

    if (trimmedSearch) {
      query.$or = [
        { name: { $regex: trimmedSearch, $options: 'i' } },
        { contactPerson: { $regex: trimmedSearch, $options: 'i' } },
        { email: { $regex: trimmedSearch, $options: 'i' } },
        { phone: { $regex: trimmedSearch, $options: 'i' } },
      ];
    }

    const suppliers = await this.supplierModel.find(query).sort({ id: 1 }).lean();
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;

    return Promise.all(
      suppliers.map(async (supplier) => ({
        ...supplier,
        analytics: await this.buildAnalyticsForSupplier(supplier, companyId),
      })),
    );
  }

  async findLookup(currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);

    return this.supplierModel
      .find({ companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID })
      .sort({ name: 1, id: 1 })
      .select({
        id: 1,
        companyId: 1,
        name: 1,
        status: 1,
        contactPerson: 1,
        email: 1,
        phone: 1,
      })
      .lean();
  }

  async create(
    createSupplierDto: CreateSupplierDto,
    currentUserIdHeader: string,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'suppliers');
    this.ensureCanManageSuppliers(currentUser.role);

    const supplierData = this.normalizeSupplierData(createSupplierDto);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    await this.ensureUniqueName(supplierData.name, companyId);

    const lastSupplier = await this.supplierModel
      .findOne()
      .sort({ id: -1 })
      .lean();
    const nextId = await this.countersService.next(
      'suppliers',
      lastSupplier?.id ?? 0,
    );

    const newSupplier = new this.supplierModel({
      id: nextId,
      companyId,
      ...supplierData,
      createdByUserId: currentUser.id,
    });

    const savedSupplier = await newSupplier.save();

    await this.activityLogService.createActivity({
      actorUserId: currentUser.id,
      actorName: currentUser.name,
      actionType: 'supplier.created',
      title: 'Supplier created',
      message: `${savedSupplier.name} was added to suppliers.`,
      entityType: 'supplier',
      entityId: savedSupplier.id,
      metadata: {
        entityLabel: savedSupplier.name,
      },
    });

    return savedSupplier;
  }

  async update(
    id: number,
    updateSupplierDto: CreateSupplierDto,
    currentUserIdHeader: string,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'suppliers');
    this.ensureCanManageSuppliers(currentUser.role);

    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const existingSupplier = await this.supplierModel
      .findOne({ id, companyId })
      .lean();

    if (!existingSupplier) {
      throw new NotFoundException('Supplier not found.');
    }

    const supplierData = this.normalizeSupplierData(updateSupplierDto);
    await this.ensureUniqueName(supplierData.name, companyId, id);

    const updatedSupplier = await this.supplierModel.findOneAndUpdate(
      { id, companyId },
      {
        ...supplierData,
        createdByUserId: existingSupplier.createdByUserId,
      },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updatedSupplier) {
      throw new NotFoundException('Supplier not found.');
    }

    await this.activityLogService.createActivity({
      actorUserId: currentUser.id,
      actorName: currentUser.name,
      actionType: 'supplier.updated',
      title: 'Supplier updated',
      message: `${updatedSupplier.name} supplier details were updated.`,
      entityType: 'supplier',
      entityId: updatedSupplier.id,
      metadata: {
        entityLabel: updatedSupplier.name,
      },
    });

    return updatedSupplier;
  }

  async remove(id: number, currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'suppliers');
    this.ensureCanManageSuppliers(currentUser.role);

    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const existingSupplier = await this.supplierModel
      .findOne({ id, companyId })
      .lean();

    if (!existingSupplier) {
      throw new NotFoundException('Supplier not found.');
    }

    const linkedPurchaseOrders = await this.purchaseOrderModel.countDocuments({
      supplierId: id,
      companyId,
    });

    if (linkedPurchaseOrders > 0) {
      throw new ConflictException(
        'This supplier is already used in purchase orders and cannot be deleted.',
      );
    }

    const deletedSupplier = await this.supplierModel.findOneAndDelete({
      id,
      companyId,
    });

    if (!deletedSupplier) {
      throw new NotFoundException('Supplier not found.');
    }

    await this.activityLogService.createActivity({
      actorUserId: currentUser.id,
      actorName: currentUser.name,
      actionType: 'supplier.deleted',
      title: 'Supplier deleted',
      message: `${existingSupplier.name} was removed from suppliers.`,
      entityType: 'supplier',
      entityId: existingSupplier.id,
      metadata: {
        entityLabel: existingSupplier.name,
      },
    });

    return {
      message: 'Supplier deleted successfully.',
    };
  }
}
