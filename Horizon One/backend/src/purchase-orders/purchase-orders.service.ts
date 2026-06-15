import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto';
import {
  PurchaseOrderApprovalActionDto,
  RejectPurchaseOrderDto,
} from './dto/purchase-order-approval-action.dto';
import { ReceivePurchaseOrderDto } from './dto/receive-purchase-order.dto';
import { RecordPurchasePaymentDto } from './dto/record-purchase-payment.dto';
import { ReversePurchaseReceivingDto } from './dto/reverse-purchase-receiving.dto';
import {
  PurchaseOrder,
  PurchaseOrderApprovalAction,
  PurchaseOrderLineItem,
  PurchaseOrderStatus,
} from './schemas/purchase-order.schema';
import { Supplier } from '../suppliers/schemas/supplier.schema';
import { Product } from '../products/schemas/product.schema';
import { User } from '../users/schemas/user.schema';
import { NotificationsService } from '../notifications/notifications.service';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { InventoryMovementsService } from '../inventory-movements/inventory-movements.service';
import {
  getInventoryRecordStatus,
  roundInventoryQuantity,
} from '../items/item-stock.utils';
import {
  getQuantityValidationMessage,
  isValidQuantityForUnit,
  normalizeItemUnit,
  roundQuantityForUnit,
} from '../items/item-unit.utils';
import { CountersService } from '../counters/counters.service';
import { StockLocationsService } from '../stock-locations/stock-locations.service';
import { MANAGEMENT_ROLES, hasRole } from '../auth/role.constants';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import { SupplierMaterialLink } from '../supplier-material-links/schemas/supplier-material-link.schema';
import { ExchangeRatesService } from '../exchange-rates/exchange-rates.service';
import {
  DEFAULT_CURRENCY,
  normalizeCurrency,
} from '../currency/currency.constants';
import { FinancialRecordsService } from '../financial-records/financial-records.service';
import {
  assertCanEditModule,
  assertCanViewModule,
} from '../accessibility/accessibility.util';

type PurchaseOrderBuildResult = {
  supplierId: number;
  supplierName: string;
  orderDate: string;
  expectedDate: string;
  notes: string;
  status: 'Draft' | 'Cancelled';
  receivingLocationId: number | null;
  receivingLocationName: string | null;
  lineItems: PurchaseOrderLineItem[];
  totalAmount: number;
  currency: string;
  baseCurrency: string;
  baseCurrencyAmount: number | null;
  exchangeRateUsed: number | null;
  exchangeRateMissing: boolean;
};

@Injectable()
export class PurchaseOrdersService implements OnModuleInit {
  constructor(
    @InjectModel(PurchaseOrder.name)
    private readonly purchaseOrderModel: Model<PurchaseOrder>,
    @InjectModel(Supplier.name)
    private readonly supplierModel: Model<Supplier>,
    @InjectModel(Product.name)
    private readonly itemModel: Model<Product>,
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    @InjectModel(SupplierMaterialLink.name)
    private readonly supplierMaterialLinkModel: Model<SupplierMaterialLink>,
    private readonly notificationsService: NotificationsService,
    private readonly activityLogService: ActivityLogService,
    private readonly inventoryMovementsService: InventoryMovementsService,
    private readonly countersService: CountersService,
    private readonly stockLocationsService: StockLocationsService,
    private readonly exchangeRatesService: ExchangeRatesService,
    private readonly financialRecordsService: FinancialRecordsService,
  ) {}

  async onModuleInit() {
    const users = await this.userModel.find().lean();
    const defaultOwner =
      users.find((user) => ['Admin', 'Manager'].includes(user.role)) ??
      users[0] ??
      null;
    const suppliers = await this.supplierModel
      .find()
      .select({ id: 1, name: 1 })
      .lean();
    const supplierNameById = new Map(
      suppliers.map((supplier) => [supplier.id, supplier.name]),
    );
    const materials = await this.itemModel
      .find({ itemType: 'Material' })
      .select({ id: 1, name: 1, sku: 1, unit: 1 })
      .lean();
    const materialById = new Map(materials.map((item) => [item.id, item]));

    if (defaultOwner) {
      await this.purchaseOrderModel.updateMany(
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

    await this.purchaseOrderModel.updateMany(
      { notes: { $exists: false } },
      { $set: { notes: '' } },
    );
    await this.purchaseOrderModel.updateMany(
      { expectedDate: { $exists: false } },
      { $set: { expectedDate: '' } },
    );
    await this.purchaseOrderModel.updateMany(
      { totalAmount: { $exists: false } },
      { $set: { totalAmount: 0 } },
    );
    await this.purchaseOrderModel.updateMany(
      { receivedAt: { $exists: false } },
      { $set: { receivedAt: null } },
    );
    await this.purchaseOrderModel.updateMany(
      { approvalHistory: { $exists: false } },
      {
        $set: {
          approvalHistory: [],
          submittedAt: null,
          submittedByUserId: null,
          submittedByName: null,
          approvedAt: null,
          approvedByUserId: null,
          approvedByName: null,
          approvalNote: null,
          rejectedAt: null,
          rejectedByUserId: null,
          rejectedByName: null,
          rejectionReason: null,
        },
      },
    );
    await this.purchaseOrderModel.updateMany(
      {
        $or: [
          { currency: { $exists: false } },
          { currency: null },
          { currency: '' },
        ],
      },
      {
        $set: {
          currency: DEFAULT_CURRENCY,
          baseCurrency: DEFAULT_CURRENCY,
          exchangeRateUsed: 1,
          exchangeRateMissing: false,
        },
      },
    );

    const purchaseOrdersToBackfill = await this.purchaseOrderModel
      .find({
        $or: [
          { supplierName: { $exists: false } },
          {
            lineItems: { $elemMatch: { receivedQuantity: { $exists: false } } },
          },
          { lineItems: { $elemMatch: { materialUnit: { $exists: false } } } },
          { lineItems: { $elemMatch: { lineTotal: { $exists: false } } } },
          {
            status: 'Received',
            lineItems: { $elemMatch: { receivedQuantity: 0 } },
          },
          {
            status: 'Ordered',
            lineItems: { $elemMatch: { receivedQuantity: { $gt: 0 } } },
          },
        ],
      })
      .lean();

    await Promise.all(
      purchaseOrdersToBackfill.map((purchaseOrder) => {
        const nextLineItems = purchaseOrder.lineItems.map((lineItem) => {
          const material = materialById.get(lineItem.materialItemId);
          const quantity = roundInventoryQuantity(
            Number(lineItem.quantity ?? 0),
          );
          const unitPrice = roundInventoryQuantity(
            Number(lineItem.unitPrice ?? 0),
          );

          return {
            materialItemId: lineItem.materialItemId,
            materialName: material?.name ?? lineItem.materialName,
            sku: material?.sku ?? lineItem.sku,
            materialUnit: normalizeItemUnit(
              material?.unit ?? lineItem.materialUnit,
            ),
            quantity,
            receivedQuantity: roundInventoryQuantity(
              Number(
                lineItem.receivedQuantity ??
                  (purchaseOrder.status === 'Received' ? quantity : 0),
              ),
            ),
            unitPrice,
            lineTotal: roundInventoryQuantity(quantity * unitPrice),
            currency: purchaseOrder.currency ?? DEFAULT_CURRENCY,
          };
        });
        const fallbackStatus: PurchaseOrderStatus =
          purchaseOrder.status === 'Cancelled'
            ? 'Cancelled'
            : purchaseOrder.status === 'Draft'
              ? 'Draft'
              : 'Ordered';
        const nextStatus = this.getPurchaseOrderStatusFromLineItems(
          nextLineItems,
          fallbackStatus,
        );

        return this.purchaseOrderModel.updateOne(
          { id: purchaseOrder.id },
          {
            $set: {
              supplierName:
                supplierNameById.get(purchaseOrder.supplierId) ??
                purchaseOrder.supplierName ??
                'Supplier',
              lineItems: nextLineItems,
              status: nextStatus,
              totalAmount: roundInventoryQuantity(
                nextLineItems.reduce(
                  (sum, lineItem) => sum + lineItem.lineTotal,
                  0,
                ),
              ),
              receivedAt:
                nextStatus === 'Received'
                  ? (purchaseOrder.receivedAt ?? new Date().toISOString())
                  : null,
            },
          },
        );
      }),
    );

    const count = await this.purchaseOrderModel.countDocuments();

    if (count === 0 && suppliers.length > 0) {
      await this.purchaseOrderModel.insertMany([
        {
          id: 1,
          companyId: DEFAULT_COMPANY_ID,
          purchaseOrderNumber: 'PO-001',
          supplierId: suppliers[0].id,
          supplierName: suppliers[0].name,
          status: 'Ordered',
          orderDate: '2026-04-28',
          expectedDate: '2026-05-04',
          notes: 'Restock main production materials.',
          createdByUserId: defaultOwner?.id ?? 1,
          totalAmount: 2150,
          lineItems: [
            {
              materialItemId: 4,
              materialName: 'Wood Board',
              sku: 'MAT-001',
              materialUnit: 'pcs',
              quantity: 25,
              receivedQuantity: 0,
              unitPrice: 86,
              lineTotal: 2150,
            },
          ],
          receivedAt: null,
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

  private ensureCanAccessPurchaseOrders(role: string): void {
    if (!hasRole(role, [...MANAGEMENT_ROLES, 'Worker'])) {
      throw new ForbiddenException(
        'You do not have permission to access purchase orders.',
      );
    }
  }

  private ensureCanManagePurchaseOrders(role: string): void {
    if (!hasRole(role, MANAGEMENT_ROLES)) {
      throw new ForbiddenException(
        'You do not have permission to manage purchase orders.',
      );
    }
  }

  private ensureCanReceivePurchaseOrders(role: string): void {
    if (!['Admin', 'Manager', 'Worker'].includes(role)) {
      throw new ForbiddenException(
        'You do not have permission to receive purchase orders.',
      );
    }
  }

  private ensureCanApprovePurchaseOrders(role: string): void {
    if (!['Admin', 'Manager'].includes(role)) {
      throw new ForbiddenException(
        'You do not have permission to approve purchase orders.',
      );
    }
  }

  private ensureCanRevisePurchaseOrder(
    currentUser: User,
    purchaseOrder: PurchaseOrder,
  ): void {
    if (
      ['Admin', 'Manager'].includes(currentUser.role) ||
      purchaseOrder.createdByUserId === currentUser.id
    ) {
      return;
    }

    throw new ForbiddenException(
      'You do not have permission to revise this purchase order.',
    );
  }

  private createApprovalHistoryEntry(
    action: PurchaseOrderApprovalAction,
    user: User,
    note = '',
  ) {
    return {
      action,
      userId: user.id,
      userName: user.name,
      note: note.trim(),
      createdAt: new Date().toISOString(),
    };
  }

  private validatePurchaseOrderReadyForApproval(
    purchaseOrder: PurchaseOrder,
  ): void {
    if (!purchaseOrder.lineItems || purchaseOrder.lineItems.length === 0) {
      throw new BadRequestException('Add at least one material line first.');
    }

    for (const lineItem of purchaseOrder.lineItems) {
      const quantity = Number(lineItem.quantity ?? 0);
      const unitPrice = Number(lineItem.unitPrice ?? 0);
      const expectedLineTotal = this.roundMoney(quantity * unitPrice);
      const storedLineTotal = this.roundMoney(Number(lineItem.lineTotal ?? 0));

      if (quantity <= 0) {
        throw new BadRequestException('Line quantities must be greater than 0.');
      }

      if (unitPrice <= 0) {
        throw new BadRequestException('Line unit prices must be greater than 0.');
      }

      if (Math.abs(expectedLineTotal - storedLineTotal) > 0.01) {
        throw new BadRequestException('Line totals need to be checked before approval.');
      }
    }

    if (purchaseOrder.exchangeRateMissing) {
      throw new BadRequestException(
        `Exchange rate from ${purchaseOrder.currency} to ${purchaseOrder.baseCurrency} is missing.`,
      );
    }
  }

  private async notifyPurchaseOrderCreator(
    purchaseOrder: PurchaseOrder,
    actorUserId: number,
    input: { title: string; message: string; type: string },
  ): Promise<void> {
    await this.notificationsService.createForRecipients(
      [purchaseOrder.createdByUserId],
      {
        title: input.title,
        message: input.message,
        type: input.type,
        relatedEntityType: 'purchaseOrder',
        relatedEntityId: purchaseOrder.id,
        actorUserId,
      },
    );
  }

  private roundMoney(value: number): number {
    return Math.round(value * 100) / 100;
  }

  private getReceivedLineCount(lineItems: PurchaseOrderLineItem[]): number {
    return lineItems.filter(
      (lineItem) =>
        roundInventoryQuantity(lineItem.receivedQuantity) >=
        roundInventoryQuantity(lineItem.quantity),
    ).length;
  }

  private getPurchaseOrderStatusFromLineItems(
    lineItems: PurchaseOrderLineItem[],
    fallbackStatus: PurchaseOrderStatus,
  ): PurchaseOrderStatus {
    if (lineItems.length === 0) {
      return fallbackStatus;
    }

    const receivedLineCount = this.getReceivedLineCount(lineItems);
    const anyReceived = lineItems.some(
      (lineItem) => roundInventoryQuantity(lineItem.receivedQuantity) > 0,
    );

    if (receivedLineCount === lineItems.length) {
      return 'Received';
    }

    if (anyReceived) {
      return 'Partially Received';
    }

    return fallbackStatus;
  }

  private generatePurchaseOrderNumber(id: number): string {
    return `PO-${String(id).padStart(3, '0')}`;
  }

  private async buildPurchaseOrderData(
    createPurchaseOrderDto: CreatePurchaseOrderDto,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<PurchaseOrderBuildResult> {
    const supplier = await this.supplierModel
      .findOne({ id: createPurchaseOrderDto.supplierId, companyId })
      .lean();

    if (!supplier) {
      throw new NotFoundException('Selected supplier was not found.');
    }

    if (supplier.status !== 'Active') {
      throw new BadRequestException('Selected supplier is inactive.');
    }

    const receivingLocation =
      await this.stockLocationsService.getLocationOrDefault(
        companyId,
        createPurchaseOrderDto.receivingLocationId,
      );

    const materialIds = createPurchaseOrderDto.lineItems.map(
      (lineItem) => lineItem.materialItemId,
    );
    const duplicateMaterialIds = materialIds.filter(
      (materialItemId, index) => materialIds.indexOf(materialItemId) !== index,
    );

    if (duplicateMaterialIds.length > 0) {
      throw new BadRequestException(
        'Add each material only once in a purchase order.',
      );
    }

    const materials = await this.itemModel
      .find({
        companyId,
        id: { $in: materialIds },
        itemType: 'Material',
      })
      .lean();
    const materialById = new Map(
      materials.map((material) => [material.id, material]),
    );
    const supplierLinks = await this.supplierMaterialLinkModel
      .find({
        companyId,
        supplierId: supplier.id,
        materialItemId: { $in: materialIds },
      })
      .lean();
    const supplierLinkByMaterialId = new Map(
      supplierLinks.map((link) => [link.materialItemId, link]),
    );

    const firstSupplierCurrency = supplierLinks.find(
      (link) => link.defaultUnitPrice != null,
    )?.defaultUnitPriceCurrency;
    const currency = normalizeCurrency(
      createPurchaseOrderDto.currency ?? firstSupplierCurrency,
      DEFAULT_CURRENCY,
    );
    const lineItems = await Promise.all(createPurchaseOrderDto.lineItems.map(async (lineItem) => {
      const material = materialById.get(lineItem.materialItemId);

      if (!material) {
        throw new NotFoundException(
          `Material with ID ${lineItem.materialItemId} was not found.`,
        );
      }

      const rawQuantity = Number(lineItem.quantity);

      if (!isValidQuantityForUnit(rawQuantity, material.unit)) {
        throw new BadRequestException(
          getQuantityValidationMessage(material.unit),
        );
      }

      const quantity = roundQuantityForUnit(rawQuantity, material.unit);
      const supplierLink = supplierLinkByMaterialId.get(material.id);

      if (
        supplierLink?.minimumOrderQuantity != null &&
        quantity < Number(supplierLink.minimumOrderQuantity)
      ) {
        throw new BadRequestException(
          `This supplier requires a minimum order quantity of ${supplierLink.minimumOrderQuantity} ${normalizeItemUnit(material.unit)}.`,
        );
      }

      const defaultUnitPrice =
        supplierLink?.defaultUnitPrice != null
          ? supplierLink.defaultUnitPrice
          : Number(material.price ?? 0);
      const defaultUnitPriceCurrency = normalizeCurrency(
        supplierLink?.defaultUnitPriceCurrency ?? material.priceCurrency,
        DEFAULT_CURRENCY,
      );
      const requestedUnitPrice = Number(lineItem.unitPrice ?? 0);
      let unitPrice = this.roundMoney(requestedUnitPrice);
      let originalUnitPrice: number | null = null;
      let originalCurrency: string | null = null;

      if (requestedUnitPrice <= 0) {
        const linePriceConversion =
          await this.exchangeRatesService.convertAmount(
            companyId,
            defaultUnitPrice,
            defaultUnitPriceCurrency,
            currency,
            createPurchaseOrderDto.orderDate,
          );

        if (
          linePriceConversion.rateMissing ||
          linePriceConversion.convertedAmount == null
        ) {
          throw new BadRequestException(
            `Exchange rate from ${defaultUnitPriceCurrency} to ${currency} is missing.`,
          );
        }

        unitPrice = this.roundMoney(linePriceConversion.convertedAmount);
        originalUnitPrice =
          defaultUnitPriceCurrency === currency
            ? null
            : linePriceConversion.originalAmount;
        originalCurrency =
          defaultUnitPriceCurrency === currency ? null : defaultUnitPriceCurrency;
      }

      if (unitPrice <= 0) {
        throw new BadRequestException('Unit price must be greater than 0.');
      }

      const lineTotal = this.roundMoney(quantity * unitPrice);

      const nextLineItem: PurchaseOrderLineItem = {
        materialItemId: material.id,
        materialName: material.name,
        sku: material.sku,
        materialUnit: normalizeItemUnit(material.unit),
        quantity,
        receivedQuantity: 0,
        unitPrice,
        lineTotal,
        currency,
        originalUnitPrice,
        originalCurrency,
      };

      return nextLineItem;
    }));

    const result = {
      supplierId: supplier.id,
      supplierName: supplier.name,
      orderDate: createPurchaseOrderDto.orderDate,
      expectedDate: createPurchaseOrderDto.expectedDate?.trim() ?? '',
      notes: createPurchaseOrderDto.notes?.trim() ?? '',
      status: createPurchaseOrderDto.status,
      receivingLocationId: receivingLocation.id,
      receivingLocationName: receivingLocation.name,
      lineItems,
      totalAmount: this.roundMoney(
        lineItems.reduce((sum, lineItem) => sum + lineItem.lineTotal, 0),
      ),
    };

    const conversion = await this.exchangeRatesService.convertToBase(
      companyId,
      result.totalAmount,
      currency,
      result.orderDate,
    );
    const lineConversionRate = conversion.exchangeRateUsed;

    return {
      ...result,
      currency: conversion.currency,
      baseCurrency: conversion.baseCurrency,
      baseCurrencyAmount: conversion.baseCurrencyAmount,
      exchangeRateUsed: conversion.exchangeRateUsed,
      exchangeRateMissing: conversion.rateMissing,
      lineItems: result.lineItems.map((lineItem) => ({
        ...lineItem,
        baseCurrencyAmount:
          lineConversionRate == null
            ? null
            : this.roundMoney(lineItem.lineTotal * lineConversionRate),
        exchangeRateUsed: lineConversionRate,
      })),
    };
  }

  private async refreshMaterialStatus(
    materialItemId: number,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
    const material = await this.itemModel.findOne({
      id: materialItemId,
      companyId,
      itemType: 'Material',
    });

    if (!material) {
      return;
    }

    material.status = getInventoryRecordStatus(material.stock);
    await material.save();
  }

  private async notifyManagersAndAdmins(
    actorUserId: number,
    companyId: number,
    input: {
      title: string;
      message: string;
      type: string;
      relatedEntityId: number;
    },
  ): Promise<void> {
    const recipients = await this.userModel
      .find({
        companyId,
        role: { $in: ['Admin', 'Manager'] },
        status: 'Active',
      })
      .select({ id: 1 })
      .lean();

    await this.notificationsService.createForRecipients(
      recipients.map((recipient) => recipient.id),
      {
        title: input.title,
        message: input.message,
        type: input.type,
        relatedEntityType: 'purchaseOrder',
        relatedEntityId: input.relatedEntityId,
        actorUserId,
      },
    );
  }

  async findAll(currentUserIdHeader: string, status = 'All', search = '') {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanViewModule(currentUser, 'purchaseOrders');
    this.ensureCanAccessPurchaseOrders(currentUser.role);

    const query: Record<string, unknown> = {
      companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
    };
    const trimmedSearch = search.trim();

    if (status && status !== 'All') {
      query.status = status;
    }

    if (trimmedSearch) {
      query.$or = [
        { purchaseOrderNumber: { $regex: trimmedSearch, $options: 'i' } },
        { supplierName: { $regex: trimmedSearch, $options: 'i' } },
        { notes: { $regex: trimmedSearch, $options: 'i' } },
        { 'lineItems.materialName': { $regex: trimmedSearch, $options: 'i' } },
      ];
    }

    return this.purchaseOrderModel.find(query).sort({ id: -1 }).lean();
  }

  async create(
    createPurchaseOrderDto: CreatePurchaseOrderDto,
    currentUserIdHeader: string,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'purchaseOrders');
    this.ensureCanManagePurchaseOrders(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;

    const purchaseOrderData = await this.buildPurchaseOrderData(
      createPurchaseOrderDto,
      companyId,
    );
    const lastPurchaseOrder = await this.purchaseOrderModel
      .findOne()
      .sort({ id: -1 })
      .lean();
    const nextId = await this.countersService.next(
      'purchaseOrders',
      lastPurchaseOrder?.id ?? 0,
    );
    const newPurchaseOrder = new this.purchaseOrderModel({
      id: nextId,
      companyId,
      purchaseOrderNumber: this.generatePurchaseOrderNumber(nextId),
      ...purchaseOrderData,
      createdByUserId: currentUser.id,
      receivedAt: null,
    });

    const savedPurchaseOrder = await newPurchaseOrder.save();

    await this.activityLogService.createActivity({
      actorUserId: currentUser.id,
      actorName: currentUser.name,
      actionType: 'purchaseOrder.created',
      title: 'Purchase order created',
      message: `${savedPurchaseOrder.purchaseOrderNumber} was created for ${savedPurchaseOrder.supplierName}.`,
      entityType: 'purchaseOrder',
      entityId: savedPurchaseOrder.id,
      metadata: {
        entityLabel: savedPurchaseOrder.purchaseOrderNumber,
        supplierName: savedPurchaseOrder.supplierName,
      },
    });

    return savedPurchaseOrder;
  }

  async update(
    id: number,
    updatePurchaseOrderDto: CreatePurchaseOrderDto,
    currentUserIdHeader: string,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'purchaseOrders');
    this.ensureCanManagePurchaseOrders(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;

    const existingPurchaseOrder = await this.purchaseOrderModel
      .findOne({ id, companyId })
      .lean();

    if (!existingPurchaseOrder) {
      throw new NotFoundException('Purchase order not found.');
    }

    if (['Cancelled', 'Received', 'Partially Received'].includes(existingPurchaseOrder.status)) {
      throw new BadRequestException(
        'Purchase orders cannot be edited after receiving has started or after cancellation.',
      );
    }

    const hasReceivedItems = (existingPurchaseOrder.lineItems ?? []).some(
      (lineItem) => roundInventoryQuantity(lineItem.receivedQuantity ?? 0) > 0,
    );

    if (
      hasReceivedItems &&
      updatePurchaseOrderDto.receivingLocationId != null &&
      Number(updatePurchaseOrderDto.receivingLocationId) !==
        Number(existingPurchaseOrder.receivingLocationId)
    ) {
      throw new BadRequestException(
        'Receiving location cannot be changed after receiving has started.',
      );
    }

    const purchaseOrderData = await this.buildPurchaseOrderData(
      updatePurchaseOrderDto,
      companyId,
    );
    const nextStatus =
      existingPurchaseOrder.status === 'Draft'
        ? purchaseOrderData.status
        : existingPurchaseOrder.status;

    const updatedPurchaseOrder = await this.purchaseOrderModel.findOneAndUpdate(
      { id, companyId },
      {
        ...purchaseOrderData,
        status: nextStatus,
        purchaseOrderNumber: existingPurchaseOrder.purchaseOrderNumber,
        createdByUserId: existingPurchaseOrder.createdByUserId,
        receivedAt: existingPurchaseOrder.receivedAt ?? null,
      },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updatedPurchaseOrder) {
      throw new NotFoundException('Purchase order not found.');
    }

    await this.activityLogService.createActivity({
      actorUserId: currentUser.id,
      actorName: currentUser.name,
      actionType: 'purchaseOrder.updated',
      title: 'Purchase order updated',
      message: `${updatedPurchaseOrder.purchaseOrderNumber} was updated.`,
      entityType: 'purchaseOrder',
      entityId: updatedPurchaseOrder.id,
      metadata: {
        entityLabel: updatedPurchaseOrder.purchaseOrderNumber,
        supplierName: updatedPurchaseOrder.supplierName,
      },
    });

    return updatedPurchaseOrder;
  }

  async remove(id: number, currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'purchaseOrders');
    this.ensureCanManagePurchaseOrders(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;

    const existingPurchaseOrder = await this.purchaseOrderModel
      .findOne({ id, companyId })
      .lean();

    if (!existingPurchaseOrder) {
      throw new NotFoundException('Purchase order not found.');
    }

    if (!['Draft', 'Cancelled'].includes(existingPurchaseOrder.status)) {
      throw new BadRequestException(
        'Only draft or cancelled purchase orders can be deleted.',
      );
    }

    const deletedPurchaseOrder = await this.purchaseOrderModel.findOneAndDelete(
      { id, companyId },
    );

    if (!deletedPurchaseOrder) {
      throw new NotFoundException('Purchase order not found.');
    }

    await this.activityLogService.createActivity({
      actorUserId: currentUser.id,
      actorName: currentUser.name,
      actionType: 'purchaseOrder.deleted',
      title: 'Purchase order deleted',
      message: `${existingPurchaseOrder.purchaseOrderNumber} was deleted.`,
      entityType: 'purchaseOrder',
      entityId: existingPurchaseOrder.id,
      metadata: {
        entityLabel: existingPurchaseOrder.purchaseOrderNumber,
        supplierName: existingPurchaseOrder.supplierName,
      },
    });

    return {
      message: 'Purchase order deleted successfully.',
    };
  }

  async submitForApproval(id: number, currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'purchaseOrders');
    this.ensureCanManagePurchaseOrders(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;

    const purchaseOrder = await this.purchaseOrderModel
      .findOne({ id, companyId })
      .lean();

    if (!purchaseOrder) {
      throw new NotFoundException('Purchase order not found.');
    }

    if (purchaseOrder.status !== 'Draft') {
      throw new BadRequestException(
        'Only draft purchase orders can be submitted for approval.',
      );
    }

    const supplier = await this.supplierModel
      .findOne({
        id: purchaseOrder.supplierId,
        companyId,
      })
      .lean();

    if (!supplier) {
      throw new BadRequestException('Selected supplier was not found.');
    }

    this.validatePurchaseOrderReadyForApproval(purchaseOrder);

    const historyEntry = this.createApprovalHistoryEntry(
      'Submitted',
      currentUser,
    );
    const updatedPurchaseOrder = await this.purchaseOrderModel.findOneAndUpdate(
      { id, companyId, status: 'Draft' },
      {
        $set: {
          status: 'Pending Approval',
          submittedAt: historyEntry.createdAt,
          submittedByUserId: currentUser.id,
          submittedByName: currentUser.name,
        },
        $push: { approvalHistory: historyEntry },
      },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updatedPurchaseOrder) {
      throw new NotFoundException('Purchase order not found.');
    }

    await this.activityLogService.createActivity({
      actorUserId: currentUser.id,
      actorName: currentUser.name,
      actionType: 'purchaseOrder.submitted',
      title: 'Purchase order submitted for approval',
      message: `${updatedPurchaseOrder.purchaseOrderNumber} is waiting for approval.`,
      entityType: 'purchaseOrder',
      entityId: updatedPurchaseOrder.id,
      metadata: {
        entityLabel: updatedPurchaseOrder.purchaseOrderNumber,
        supplierName: updatedPurchaseOrder.supplierName,
        oldStatus: 'Draft',
        newStatus: 'Pending Approval',
      },
    });

    await this.notifyManagersAndAdmins(currentUser.id, companyId, {
      title: 'Purchase order submitted for approval',
      message: `${updatedPurchaseOrder.purchaseOrderNumber} from ${updatedPurchaseOrder.supplierName} is waiting for approval.`,
      type: 'purchaseOrder.submitted',
      relatedEntityId: updatedPurchaseOrder.id,
    });

    return updatedPurchaseOrder;
  }

  async approve(
    id: number,
    body: PurchaseOrderApprovalActionDto,
    currentUserIdHeader: string,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'purchaseOrders');
    this.ensureCanApprovePurchaseOrders(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;

    const purchaseOrder = await this.purchaseOrderModel
      .findOne({ id, companyId })
      .lean();

    if (!purchaseOrder) {
      throw new NotFoundException('Purchase order not found.');
    }

    if (purchaseOrder.status !== 'Pending Approval') {
      throw new BadRequestException(
        'Only purchase orders waiting for approval can be approved.',
      );
    }

    this.validatePurchaseOrderReadyForApproval(purchaseOrder);

    const note = body.note?.trim() ?? '';
    const historyEntry = this.createApprovalHistoryEntry(
      'Approved',
      currentUser,
      note,
    );
    const updatedPurchaseOrder = await this.purchaseOrderModel.findOneAndUpdate(
      { id, companyId, status: 'Pending Approval' },
      {
        $set: {
          status: 'Approved',
          approvedAt: historyEntry.createdAt,
          approvedByUserId: currentUser.id,
          approvedByName: currentUser.name,
          approvalNote: note || null,
        },
        $push: { approvalHistory: historyEntry },
      },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updatedPurchaseOrder) {
      throw new NotFoundException('Purchase order not found.');
    }

    await this.activityLogService.createActivity({
      actorUserId: currentUser.id,
      actorName: currentUser.name,
      actionType: 'purchaseOrder.approved',
      title: 'Purchase order approved',
      message: `${updatedPurchaseOrder.purchaseOrderNumber} was approved.`,
      entityType: 'purchaseOrder',
      entityId: updatedPurchaseOrder.id,
      metadata: {
        entityLabel: updatedPurchaseOrder.purchaseOrderNumber,
        supplierName: updatedPurchaseOrder.supplierName,
        note,
        oldStatus: 'Pending Approval',
        newStatus: 'Approved',
      },
    });

    await this.notifyPurchaseOrderCreator(updatedPurchaseOrder, currentUser.id, {
      title: 'Purchase order approved',
      message: `${updatedPurchaseOrder.purchaseOrderNumber} was approved.`,
      type: 'purchaseOrder.approved',
    });

    return updatedPurchaseOrder;
  }

  async reject(
    id: number,
    body: RejectPurchaseOrderDto,
    currentUserIdHeader: string,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'purchaseOrders');
    this.ensureCanApprovePurchaseOrders(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const reason = body.reason?.trim() ?? '';

    if (!reason) {
      throw new BadRequestException('Rejection reason is required.');
    }

    const purchaseOrder = await this.purchaseOrderModel
      .findOne({ id, companyId })
      .lean();

    if (!purchaseOrder) {
      throw new NotFoundException('Purchase order not found.');
    }

    if (purchaseOrder.status !== 'Pending Approval') {
      throw new BadRequestException(
        'Only purchase orders waiting for approval can be rejected.',
      );
    }

    const historyEntry = this.createApprovalHistoryEntry(
      'Rejected',
      currentUser,
      reason,
    );
    const updatedPurchaseOrder = await this.purchaseOrderModel.findOneAndUpdate(
      { id, companyId, status: 'Pending Approval' },
      {
        $set: {
          status: 'Rejected',
          rejectedAt: historyEntry.createdAt,
          rejectedByUserId: currentUser.id,
          rejectedByName: currentUser.name,
          rejectionReason: reason,
        },
        $push: { approvalHistory: historyEntry },
      },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updatedPurchaseOrder) {
      throw new NotFoundException('Purchase order not found.');
    }

    await this.activityLogService.createActivity({
      actorUserId: currentUser.id,
      actorName: currentUser.name,
      actionType: 'purchaseOrder.rejected',
      title: 'Purchase order rejected',
      message: `${updatedPurchaseOrder.purchaseOrderNumber} was rejected: ${reason}`,
      entityType: 'purchaseOrder',
      entityId: updatedPurchaseOrder.id,
      metadata: {
        entityLabel: updatedPurchaseOrder.purchaseOrderNumber,
        supplierName: updatedPurchaseOrder.supplierName,
        reason,
        oldStatus: 'Pending Approval',
        newStatus: 'Rejected',
      },
    });

    await this.notifyPurchaseOrderCreator(updatedPurchaseOrder, currentUser.id, {
      title: 'Purchase order rejected',
      message: `${updatedPurchaseOrder.purchaseOrderNumber} was rejected: ${reason}`,
      type: 'purchaseOrder.rejected',
    });

    return updatedPurchaseOrder;
  }

  async reopenRejected(id: number, currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'purchaseOrders');
    this.ensureCanManagePurchaseOrders(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;

    const purchaseOrder = await this.purchaseOrderModel
      .findOne({ id, companyId })
      .lean();

    if (!purchaseOrder) {
      throw new NotFoundException('Purchase order not found.');
    }

    if (purchaseOrder.status !== 'Rejected') {
      throw new BadRequestException(
        'Only rejected purchase orders can be revised.',
      );
    }

    this.ensureCanRevisePurchaseOrder(currentUser, purchaseOrder);

    const historyEntry = this.createApprovalHistoryEntry(
      'Reopened',
      currentUser,
      'Reopened for revision',
    );
    const updatedPurchaseOrder = await this.purchaseOrderModel.findOneAndUpdate(
      { id, companyId, status: 'Rejected' },
      {
        $set: {
          status: 'Draft',
        },
        $push: { approvalHistory: historyEntry },
      },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updatedPurchaseOrder) {
      throw new NotFoundException('Purchase order not found.');
    }

    await this.activityLogService.createActivity({
      actorUserId: currentUser.id,
      actorName: currentUser.name,
      actionType: 'purchaseOrder.reopened',
      title: 'Purchase order reopened for revision',
      message: `${updatedPurchaseOrder.purchaseOrderNumber} was reopened for revision.`,
      entityType: 'purchaseOrder',
      entityId: updatedPurchaseOrder.id,
      metadata: {
        entityLabel: updatedPurchaseOrder.purchaseOrderNumber,
        supplierName: updatedPurchaseOrder.supplierName,
        oldStatus: 'Rejected',
        newStatus: 'Draft',
      },
    });

    return updatedPurchaseOrder;
  }

  async markOrdered(id: number, currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'purchaseOrders');
    this.ensureCanApprovePurchaseOrders(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;

    const purchaseOrder = await this.purchaseOrderModel
      .findOne({ id, companyId })
      .lean();

    if (!purchaseOrder) {
      throw new NotFoundException('Purchase order not found.');
    }

    if (purchaseOrder.status !== 'Approved') {
      throw new BadRequestException(
        'Only approved purchase orders can be marked as ordered.',
      );
    }

    this.validatePurchaseOrderReadyForApproval(purchaseOrder);

    const historyEntry = this.createApprovalHistoryEntry(
      'Ordered',
      currentUser,
    );
    const updatedPurchaseOrder = await this.purchaseOrderModel.findOneAndUpdate(
      { id, companyId, status: 'Approved' },
      {
        $set: {
          status: 'Ordered',
        },
        $push: { approvalHistory: historyEntry },
      },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updatedPurchaseOrder) {
      throw new NotFoundException('Purchase order not found.');
    }

    await this.activityLogService.createActivity({
      actorUserId: currentUser.id,
      actorName: currentUser.name,
      actionType: 'purchaseOrder.markedOrdered',
      title: 'Purchase order marked as ordered',
      message: `${updatedPurchaseOrder.purchaseOrderNumber} was marked as ordered.`,
      entityType: 'purchaseOrder',
      entityId: updatedPurchaseOrder.id,
      metadata: {
        entityLabel: updatedPurchaseOrder.purchaseOrderNumber,
        supplierName: updatedPurchaseOrder.supplierName,
        oldStatus: 'Approved',
        newStatus: 'Ordered',
      },
    });

    await this.notifyManagersAndAdmins(currentUser.id, companyId, {
      title: 'Purchase order marked as ordered',
      message: `${updatedPurchaseOrder.purchaseOrderNumber} from ${updatedPurchaseOrder.supplierName} was marked as ordered.`,
      type: 'purchaseOrder.markedOrdered',
      relatedEntityId: updatedPurchaseOrder.id,
    });

    return updatedPurchaseOrder;
  }

  async recordPayment(
    id: number,
    dto: RecordPurchasePaymentDto,
    currentUserIdHeader: string,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'purchaseOrders');
    this.ensureCanManagePurchaseOrders(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const purchaseOrder = await this.purchaseOrderModel
      .findOne({ id, companyId })
      .lean();

    if (!purchaseOrder) {
      throw new NotFoundException('Purchase order not found.');
    }

    if (!['Ordered', 'Partially Received', 'Received'].includes(purchaseOrder.status)) {
      throw new BadRequestException(
        'Payments can be recorded after a purchase order is ordered.',
      );
    }

    const purchaseOrderCurrency = normalizeCurrency(
      purchaseOrder.currency,
      DEFAULT_CURRENCY,
    );
    const paymentCurrency = normalizeCurrency(dto.currency, purchaseOrderCurrency);
    const amount = this.roundMoney(Number(dto.amount));

    if (paymentCurrency !== purchaseOrderCurrency) {
      throw new BadRequestException(
        'Payment currency must match the purchase order currency.',
      );
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException('Payment amount must be greater than 0.');
    }

    const paidAmount = await this.getPaidAmountForPurchaseOrder(
      currentUser,
      purchaseOrder.id,
      purchaseOrderCurrency,
    );
    const paymentInPurchaseCurrency = await this.exchangeRatesService.convertAmount(
      companyId,
      amount,
      paymentCurrency,
      purchaseOrderCurrency,
      dto.paymentDate,
    );

    if (
      paymentInPurchaseCurrency.rateMissing ||
      paymentInPurchaseCurrency.convertedAmount == null
    ) {
      throw new BadRequestException(
        `Exchange rate from ${paymentCurrency} to ${purchaseOrderCurrency} is missing.`,
      );
    }

    const remainingAmount = this.roundMoney(
      Number(purchaseOrder.totalAmount ?? 0) - paidAmount,
    );

    if (paymentInPurchaseCurrency.convertedAmount > remainingAmount + 0.000001) {
      throw new BadRequestException(
        'Payment amount cannot be greater than the remaining amount.',
      );
    }

    const payment = await this.financialRecordsService.createPurchaseOrderPayment(
      purchaseOrder,
      currentUser,
      {
        amount,
        currency: paymentCurrency,
        paymentDate: dto.paymentDate,
        paymentMethod: dto.paymentMethod,
        note: dto.note,
      },
    );

    await this.activityLogService.createActivity({
      actorUserId: currentUser.id,
      actorName: currentUser.name,
      actionType: 'purchaseOrder.paymentRecorded',
      title: 'Purchase order payment recorded',
      message: `${this.roundMoney(amount)} ${payment.currency} was recorded for ${purchaseOrder.purchaseOrderNumber}.`,
      entityType: 'purchaseOrder',
      entityId: purchaseOrder.id,
      metadata: {
        entityLabel: purchaseOrder.purchaseOrderNumber,
        supplierName: purchaseOrder.supplierName,
        amount,
        currency: payment.currency,
        financialRecordId: payment.id,
        financialRecordNumber: payment.recordNumber,
      },
      companyId,
    });

    return {
      message: 'Payment recorded.',
      purchaseOrder,
      financialRecord: payment,
    };
  }

  private async getPaidAmountForPurchaseOrder(
    currentUser: User,
    purchaseOrderId: number,
    purchaseOrderCurrency?: string | null,
  ): Promise<number> {
    const records = await this.financialRecordsService.getSourceRecords(
      currentUser,
      'Purchase Order',
      purchaseOrderId,
    );
    let paidAmount = 0;
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const targetCurrency = normalizeCurrency(purchaseOrderCurrency, DEFAULT_CURRENCY);

    for (const record of records) {
      if (record.status === 'Cancelled' || record.type !== 'Purchase') {
        continue;
      }

      const conversion = await this.exchangeRatesService.convertAmount(
        companyId,
        Number(record.amount ?? 0),
        record.currency,
        targetCurrency,
        record.recordDate,
      );

      if (conversion.rateMissing || conversion.convertedAmount == null) {
        continue;
      }

      paidAmount += conversion.convertedAmount;
    }

    return this.roundMoney(paidAmount);
  }

  async receive(
    id: number,
    receivePurchaseOrderDto: ReceivePurchaseOrderDto,
    currentUserIdHeader: string,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'purchaseOrders');
    this.ensureCanReceivePurchaseOrders(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;

    const purchaseOrder = await this.purchaseOrderModel
      .findOne({ id, companyId })
      .lean();

    if (!purchaseOrder) {
      throw new NotFoundException('Purchase order not found.');
    }

    if (purchaseOrder.status === 'Received') {
      throw new BadRequestException(
        'This purchase order has already been received.',
      );
    }

    if (purchaseOrder.status === 'Cancelled') {
      throw new BadRequestException(
        'Cancelled purchase orders cannot be received.',
      );
    }

    if (!['Ordered', 'Partially Received'].includes(purchaseOrder.status)) {
      throw new BadRequestException(
        'Only ordered or partially received purchase orders can be received into stock.',
      );
    }

    const materialIds = purchaseOrder.lineItems.map(
      (lineItem) => lineItem.materialItemId,
    );
    const materials = await this.itemModel
      .find({ companyId, id: { $in: materialIds }, itemType: 'Material' })
      .lean();
    const materialById = new Map(
      materials.map((material) => [material.id, material]),
    );

    for (const lineItem of purchaseOrder.lineItems) {
      if (!materialById.has(lineItem.materialItemId)) {
        throw new NotFoundException(
          `${lineItem.materialName} is no longer available as a material item.`,
        );
      }
    }

    const receiptByMaterialId = new Map<number, number>();

    for (const receiptLine of receivePurchaseOrderDto.lineItems) {
      const lineItem = purchaseOrder.lineItems.find(
        (item) => item.materialItemId === receiptLine.materialItemId,
      );

      if (!lineItem) {
        throw new BadRequestException(
          'Choose materials that belong to this purchase order.',
        );
      }

      const quantityReceived = roundInventoryQuantity(
        receiptLine.quantityReceived,
      );
      const material = materialById.get(lineItem.materialItemId);

      if (!isValidQuantityForUnit(quantityReceived, material?.unit)) {
        throw new BadRequestException(
          getQuantityValidationMessage(material?.unit),
        );
      }
      const alreadyReceived = roundInventoryQuantity(
        lineItem.receivedQuantity ?? 0,
      );
      const remainingQuantity = roundInventoryQuantity(
        lineItem.quantity - alreadyReceived,
      );
      const totalReceivingForLine = roundInventoryQuantity(
        (receiptByMaterialId.get(lineItem.materialItemId) ?? 0) +
          quantityReceived,
      );

      if (totalReceivingForLine > remainingQuantity) {
        throw new BadRequestException(
          `${lineItem.materialName} only has ${remainingQuantity} ${lineItem.materialUnit} left to receive.`,
        );
      }

      receiptByMaterialId.set(lineItem.materialItemId, totalReceivingForLine);
    }

    const appliedReceipts: Array<{
      materialItemId: number;
      quantity: number;
      locationId: number;
    }> = [];
    const createdMovementIds: number[] = [];
    const storedReceivingLocationId =
      purchaseOrder.receivingLocationId ?? receivePurchaseOrderDto.locationId;

    if (
      purchaseOrder.receivingLocationId &&
      receivePurchaseOrderDto.locationId != null &&
      Number(receivePurchaseOrderDto.locationId) !==
        Number(purchaseOrder.receivingLocationId)
    ) {
      throw new BadRequestException(
        'Purchase receiving must use the purchase order receiving location.',
      );
    }

    const receivingLocation =
      await this.stockLocationsService.getLocationOrDefault(
        companyId,
        storedReceivingLocationId ?? null,
      );

    try {
      for (const [materialItemId, quantity] of receiptByMaterialId.entries()) {
        const lineItem = purchaseOrder.lineItems.find(
          (item) => item.materialItemId === materialItemId,
        );

        if (!lineItem) {
          continue;
        }

        const material = await this.itemModel.findOne({
          id: materialItemId,
          companyId,
          itemType: 'Material',
        });

        if (!material) {
          throw new NotFoundException(
            `${lineItem.materialName} is no longer available as a material item.`,
          );
        }

        const balanceChange =
          await this.stockLocationsService.adjustStockBalance({
            companyId,
            itemId: materialItemId,
            locationId: receivingLocation.id,
            quantityChange: quantity,
          });

        appliedReceipts.push({
          materialItemId,
          quantity,
          locationId: receivingLocation.id,
        });

        const movement = await this.inventoryMovementsService.createMovement({
          itemId: material.id,
          itemName: material.name,
          itemType: 'Material',
          itemUnit: material.unit,
          movementType: 'Purchase Received',
          quantityChange: quantity,
          stockBefore: balanceChange.locationStockBefore,
          stockAfter: balanceChange.locationStockAfter,
          locationId: receivingLocation.id,
          locationName: receivingLocation.name,
          reason: 'Purchase order received',
          message: `${material.name} was received into ${receivingLocation.name} from ${purchaseOrder.supplierName} on ${purchaseOrder.purchaseOrderNumber}.`,
          relatedEntityType: 'purchaseOrder',
          relatedEntityId: purchaseOrder.id,
          actorUserId: currentUser.id,
          actorName: currentUser.name,
          companyId,
        });
        createdMovementIds.push(movement.id);
      }
    } catch (error) {
      for (const receipt of appliedReceipts.reverse()) {
        await this.itemModel.updateOne(
          {
            id: receipt.materialItemId,
            companyId,
            itemType: 'Material',
          },
          {
            $inc: { stock: -receipt.quantity },
          },
        );
        await this.refreshMaterialStatus(receipt.materialItemId, companyId);
      }
      await this.inventoryMovementsService.removeMovementsByIds(
        createdMovementIds,
      );

      throw error;
    }

    const receivedAt = new Date().toISOString();
    const nextLineItems = purchaseOrder.lineItems.map((lineItem) => ({
      ...lineItem,
      receivedQuantity: roundInventoryQuantity(
        Number(lineItem.receivedQuantity ?? 0) +
          (receiptByMaterialId.get(lineItem.materialItemId) ?? 0),
      ),
    }));
    const nextStatus = this.getPurchaseOrderStatusFromLineItems(
      nextLineItems,
      'Ordered',
    );
    let updatedPurchaseOrder: PurchaseOrder | null = null;

    try {
      updatedPurchaseOrder = await this.purchaseOrderModel.findOneAndUpdate(
        { id, companyId },
        {
          $set: {
            status: nextStatus,
            receivedAt: nextStatus === 'Received' ? receivedAt : null,
            receivingLocationId: receivingLocation.id,
            receivingLocationName: receivingLocation.name,
            lineItems: nextLineItems,
          },
        },
        { returnDocument: 'after', runValidators: true },
      );

      if (!updatedPurchaseOrder) {
        throw new NotFoundException('Purchase order not found.');
      }
    } catch (error) {
      for (const receipt of appliedReceipts.reverse()) {
        await this.stockLocationsService.adjustStockBalance({
          companyId,
          itemId: receipt.materialItemId,
          locationId: receipt.locationId,
          quantityChange: -receipt.quantity,
        });
      }
      await this.inventoryMovementsService.removeMovementsByIds(
        createdMovementIds,
      );

      throw error;
    }

    await this.activityLogService.createActivity({
      actorUserId: currentUser.id,
      actorName: currentUser.name,
      actionType: 'purchaseOrder.received',
      title:
        updatedPurchaseOrder.status === 'Received'
          ? 'Purchase order received'
          : 'Purchase order partially received',
      message:
        updatedPurchaseOrder.status === 'Received'
          ? `${updatedPurchaseOrder.purchaseOrderNumber} was received and stock was updated.`
          : `${updatedPurchaseOrder.purchaseOrderNumber} was partially received and stock was updated.`,
      entityType: 'purchaseOrder',
      entityId: updatedPurchaseOrder.id,
      metadata: {
        entityLabel: updatedPurchaseOrder.purchaseOrderNumber,
        supplierName: updatedPurchaseOrder.supplierName,
      },
    });

    await this.notifyManagersAndAdmins(currentUser.id, companyId, {
      title:
        updatedPurchaseOrder.status === 'Received'
          ? 'Purchase order received'
          : 'Purchase order partially received',
      message:
        updatedPurchaseOrder.status === 'Received'
          ? `${updatedPurchaseOrder.purchaseOrderNumber} from ${updatedPurchaseOrder.supplierName} was received and stock was updated.`
          : `${updatedPurchaseOrder.purchaseOrderNumber} from ${updatedPurchaseOrder.supplierName} was partially received and stock was updated.`,
      type: 'purchaseOrder.received',
      relatedEntityId: updatedPurchaseOrder.id,
    });

    return {
      message: 'Stock received successfully.',
      purchaseOrder: updatedPurchaseOrder,
    };
  }

  async reverseReceiving(
    id: number,
    dto: ReversePurchaseReceivingDto,
    currentUserIdHeader: string,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'purchaseOrders');
    this.ensureCanReceivePurchaseOrders(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const reason = dto.reason.trim();

    if (!reason) {
      throw new BadRequestException('Reversal reason is required.');
    }

    const purchaseOrder = await this.purchaseOrderModel
      .findOne({ id, companyId })
      .lean();

    if (!purchaseOrder) {
      throw new NotFoundException('Purchase order not found.');
    }

    if (!['Partially Received', 'Received'].includes(purchaseOrder.status)) {
      throw new BadRequestException(
        'Only received purchase orders can have receiving reversed.',
      );
    }

    if (!purchaseOrder.receivingLocationId) {
      throw new BadRequestException(
        'This receiving cannot be reversed because the receiving location is missing.',
      );
    }

    const receivedLines = purchaseOrder.lineItems
      .map((lineItem) => ({
        ...lineItem,
        receivedQuantity: roundInventoryQuantity(lineItem.receivedQuantity ?? 0),
      }))
      .filter((lineItem) => lineItem.receivedQuantity > 0);

    if (receivedLines.length === 0) {
      throw new BadRequestException('There is no received stock to reverse.');
    }

    const receivingLocation =
      await this.stockLocationsService.getLocationOrDefault(
        companyId,
        purchaseOrder.receivingLocationId,
      );
    const materialIds = receivedLines.map((lineItem) => lineItem.materialItemId);
    const materials = await this.itemModel
      .find({ companyId, id: { $in: materialIds }, itemType: 'Material' })
      .lean();
    const materialById = new Map(
      materials.map((material) => [material.id, material]),
    );
    const appliedReversals: Array<{
      materialItemId: number;
      quantity: number;
      locationId: number;
    }> = [];
    const createdMovementIds: number[] = [];

    try {
      for (const lineItem of receivedLines) {
        const material = materialById.get(lineItem.materialItemId);

        if (!material) {
          throw new NotFoundException(
            `${lineItem.materialName} is no longer available as a material item.`,
          );
        }

        const quantity = roundQuantityForUnit(
          lineItem.receivedQuantity,
          material.unit,
        );
        const balanceChange =
          await this.stockLocationsService.adjustStockBalance({
            companyId,
            itemId: material.id,
            locationId: receivingLocation.id,
            quantityChange: -quantity,
          });

        appliedReversals.push({
          materialItemId: material.id,
          quantity,
          locationId: receivingLocation.id,
        });

        const movement = await this.inventoryMovementsService.createMovement({
          itemId: material.id,
          itemName: material.name,
          itemType: 'Material',
          itemUnit: material.unit,
          movementType: 'Purchase Receiving Reversed',
          quantityChange: -quantity,
          stockBefore: balanceChange.locationStockBefore,
          stockAfter: balanceChange.locationStockAfter,
          locationId: receivingLocation.id,
          locationName: receivingLocation.name,
          reason: 'Purchase receiving reversed',
          message: `${material.name} receiving was reversed from ${receivingLocation.name} on ${purchaseOrder.purchaseOrderNumber}. Reason: ${reason}`,
          relatedEntityType: 'purchaseOrder',
          relatedEntityId: purchaseOrder.id,
          actorUserId: currentUser.id,
          actorName: currentUser.name,
          companyId,
          isReversal: true,
          reversedFromMovementId: null,
          reversalReason: reason,
        });
        createdMovementIds.push(movement.id);
      }

      const reversedAt = new Date().toISOString();
      const nextLineItems = purchaseOrder.lineItems.map((lineItem) => ({
        ...lineItem,
        receivedQuantity: 0,
      }));
      const updatedPurchaseOrder =
        await this.purchaseOrderModel.findOneAndUpdate(
          { id, companyId },
          {
            $set: {
              status: 'Ordered',
              receivedAt: null,
              receivingLocationId: null,
              receivingLocationName: null,
              receivingReversedAt: reversedAt,
              receivingReversedByUserId: currentUser.id,
              receivingReversedByName: currentUser.name,
              receivingReversalReason: reason,
              lineItems: nextLineItems,
            },
          },
          { returnDocument: 'after', runValidators: true },
        );

      if (!updatedPurchaseOrder) {
        throw new NotFoundException('Purchase order not found.');
      }

      try {
        await this.activityLogService.createActivity({
          actorUserId: currentUser.id,
          actorName: currentUser.name,
          actionType: 'purchaseOrder.receivingReversed',
          title: 'Purchase receiving reversed',
          message: `${updatedPurchaseOrder.purchaseOrderNumber} receiving was reversed. Reason: ${reason}`,
          entityType: 'purchaseOrder',
          entityId: updatedPurchaseOrder.id,
          metadata: {
            entityLabel: updatedPurchaseOrder.purchaseOrderNumber,
            supplierName: updatedPurchaseOrder.supplierName,
            locationName: receivingLocation.name,
            reversalReason: reason,
          },
          companyId,
        });
      } catch {
        // Stock history is the source of truth; activity should not undo a safe reversal.
      }

      try {
        await this.notifyManagersAndAdmins(currentUser.id, companyId, {
          title: 'Purchase receiving reversed',
          message: `${updatedPurchaseOrder.purchaseOrderNumber} receiving was reversed. Reason: ${reason}`,
          type: 'purchaseOrder.receivingReversed',
          relatedEntityId: updatedPurchaseOrder.id,
        });
      } catch {
        // Notification delivery should not undo a completed reversal.
      }

      return {
        message: 'Purchase receiving reversed.',
        purchaseOrder: updatedPurchaseOrder,
      };
    } catch (error) {
      for (const reversal of appliedReversals.reverse()) {
        await this.stockLocationsService.adjustStockBalance({
          companyId,
          itemId: reversal.materialItemId,
          locationId: reversal.locationId,
          quantityChange: reversal.quantity,
        });
      }
      await this.inventoryMovementsService.removeMovementsByIds(
        createdMovementIds,
      );

      throw error;
    }
  }
}
