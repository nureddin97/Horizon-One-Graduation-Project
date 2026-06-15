import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import {
  DEFAULT_CURRENCY,
  normalizeCurrency,
  roundMoney,
} from '../currency/currency.constants';
import { ExchangeRatesService } from '../exchange-rates/exchange-rates.service';
import { NotificationsService } from '../notifications/notifications.service';
import { Order } from '../orders/schemas/order.schema';
import { Product } from '../products/schemas/product.schema';
import { Customer } from '../customers/schemas/customer.schema';
import { CountersService } from '../counters/counters.service';
import { User } from '../users/schemas/user.schema';
import {
  getQuantityValidationMessage,
  isValidQuantityForUnit,
  normalizeItemUnit,
  roundQuantityForUnit,
} from '../items/item-unit.utils';
import { CreateQuotationDto } from './dto/create-quotation.dto';
import { QuotationNoteDto, RejectQuotationDto } from './dto/quotation-action.dto';
import {
  Quotation,
  QuotationDocument,
  QuotationLine,
  QuotationStatus,
} from './schemas/quotation.schema';
import {
  assertCanEditModule,
  assertCanViewModule,
} from '../accessibility/accessibility.util';

@Injectable()
export class QuotationsService {
  constructor(
    @InjectModel(Quotation.name)
    private readonly quotationModel: Model<QuotationDocument>,
    @InjectModel(Customer.name)
    private readonly customerModel: Model<Customer>,
    @InjectModel(Product.name)
    private readonly productModel: Model<Product>,
    @InjectModel(Order.name)
    private readonly orderModel: Model<Order>,
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    private readonly countersService: CountersService,
    private readonly exchangeRatesService: ExchangeRatesService,
    private readonly activityLogService: ActivityLogService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async findAll(currentUser: User) {
    assertCanViewModule(currentUser, 'quotations');
    this.ensureCanView(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;

    return this.quotationModel
      .find({ companyId })
      .sort({ createdAt: -1, id: -1 })
      .lean();
  }

  async create(currentUser: User, dto: CreateQuotationDto) {
    assertCanEditModule(currentUser, 'quotations');
    this.ensureCanManage(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const now = new Date().toISOString();
    const lastQuotation = await this.quotationModel
      .findOne()
      .sort({ id: -1 })
      .lean();
    const nextId = await this.countersService.next(
      'quotations',
      lastQuotation?.id ?? 0,
    );
    const quotationNumber = this.generateQuotationNumber(nextId);
    const quotationData = await this.buildQuotationData(dto, companyId);

    const quotation = await this.quotationModel.create({
      id: nextId,
      companyId,
      quotationNumber,
      status: 'Draft',
      createdByUserId: currentUser.id,
      createdByName: currentUser.name,
      createdAt: now,
      updatedAt: now,
      ...quotationData,
    });

    await this.logQuotation(
      quotation,
      currentUser,
      'quotation.created',
      'Quotation created',
      `${quotation.quotationNumber} was created for ${quotation.customerName}.`,
    );

    return quotation;
  }

  async update(id: number, currentUser: User, dto: CreateQuotationDto) {
    assertCanEditModule(currentUser, 'quotations');
    this.ensureCanManage(currentUser.role);
    const quotation = await this.getQuotationOrThrow(id, currentUser);

    if (quotation.status !== 'Draft') {
      throw new BadRequestException(
        'Only draft quotations can be edited. Revise this quotation before changing details.',
      );
    }

    const quotationData = await this.buildQuotationData(
      dto,
      quotation.companyId ?? DEFAULT_COMPANY_ID,
    );
    const updated = await this.quotationModel.findOneAndUpdate(
      { id, companyId: quotation.companyId ?? DEFAULT_COMPANY_ID },
      {
        $set: {
          ...quotationData,
          updatedAt: new Date().toISOString(),
        },
      },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updated) {
      throw new NotFoundException('Quotation not found.');
    }

    await this.logQuotation(
      updated,
      currentUser,
      'quotation.updated',
      'Quotation updated',
      `${updated.quotationNumber} was updated.`,
    );

    return updated;
  }

  async send(id: number, currentUser: User, dto: QuotationNoteDto) {
    const quotation = await this.transitionQuotation(
      id,
      currentUser,
      'Sent',
      {
        sentAt: new Date().toISOString(),
        notes: this.mergeNote(dto.note),
      },
      'quotation.sent',
      'Quotation sent',
      'Draft',
    );

    await this.notifyManagersAndAdmins(currentUser, quotation, {
      title: 'Quotation sent',
      message: `${quotation.quotationNumber} was marked as sent.`,
      type: 'quotation.sent',
    });

    return quotation;
  }

  async accept(id: number, currentUser: User, dto: QuotationNoteDto) {
    const quotation = await this.transitionQuotation(
      id,
      currentUser,
      'Accepted',
      {
        acceptedAt: new Date().toISOString(),
        notes: this.mergeNote(dto.note),
      },
      'quotation.accepted',
      'Quotation accepted',
      'Sent',
    );

    await this.notifyCreator(currentUser, quotation, {
      title: 'Quotation accepted',
      message: `${quotation.quotationNumber} was accepted.`,
      type: 'quotation.accepted',
    });

    return quotation;
  }

  async reject(id: number, currentUser: User, dto: RejectQuotationDto) {
    const reason = dto.reason.trim();

    if (!reason) {
      throw new BadRequestException('Rejection reason is required.');
    }

    const quotation = await this.transitionQuotation(
      id,
      currentUser,
      'Rejected',
      {
        rejectedAt: new Date().toISOString(),
        rejectionReason: reason,
      },
      'quotation.rejected',
      'Quotation rejected',
      'Sent',
      reason,
    );

    await this.notifyCreator(currentUser, quotation, {
      title: 'Quotation rejected',
      message: `${quotation.quotationNumber} was rejected. Reason: ${reason}`,
      type: 'quotation.rejected',
    });

    return quotation;
  }

  async cancel(id: number, currentUser: User, dto: QuotationNoteDto) {
    const quotation = await this.getQuotationOrThrow(id, currentUser);

    if (['Converted', 'Cancelled'].includes(quotation.status)) {
      throw new BadRequestException('This quotation is already closed.');
    }

    return this.transitionQuotation(
      id,
      currentUser,
      'Cancelled',
      { notes: this.mergeNote(dto.note) },
      'quotation.cancelled',
      'Quotation cancelled',
      quotation.status,
      dto.note,
    );
  }

  async convertToOrder(id: number, currentUser: User) {
    assertCanEditModule(currentUser, 'quotations');
    this.ensureCanManage(currentUser.role);
    const quotation = await this.getQuotationOrThrow(id, currentUser);
    const companyId = quotation.companyId ?? DEFAULT_COMPANY_ID;

    if (quotation.status !== 'Accepted') {
      throw new BadRequestException(
        'Only accepted quotations can be converted to orders.',
      );
    }

    if (quotation.convertedOrderId) {
      throw new BadRequestException('This quotation was already converted.');
    }

    if (quotation.lineItems.length === 0) {
      throw new BadRequestException('Add at least one item before converting.');
    }

    const lastOrder = await this.orderModel.findOne().sort({ id: -1 }).lean();
    const nextOrderId = await this.countersService.next(
      'orders',
      lastOrder?.id ?? 0,
    );
    const orderNumber = this.generateOrderNumber(nextOrderId);
    const order = await this.orderModel.create({
      id: nextOrderId,
      companyId,
      orderNumber,
      customerId: quotation.customerId,
      customerName: quotation.customerName,
      orderDate: new Date().toISOString().slice(0, 10),
      status: 'Pending',
      fulfillmentLocationId: null,
      createdByUserId: currentUser.id,
      totalAmount: quotation.totalAmount,
      currency: normalizeCurrency(quotation.currency, DEFAULT_CURRENCY),
      baseCurrency: normalizeCurrency(quotation.baseCurrency, DEFAULT_CURRENCY),
      baseCurrencyAmount: quotation.baseCurrencyTotal ?? null,
      exchangeRateUsed: quotation.exchangeRateUsed ?? null,
      exchangeRateMissing: quotation.missingExchangeRate ?? false,
      linkedQuotationId: quotation.id,
      linkedQuotationNumber: quotation.quotationNumber,
      items: quotation.lineItems.map((lineItem) => ({
        productId: lineItem.itemId,
        productName: lineItem.itemName,
        sku: lineItem.sku,
        productUnit: normalizeItemUnit(lineItem.unit),
        quantity: lineItem.quantity,
        unitPrice: lineItem.unitPrice,
        lineTotal: lineItem.lineTotal,
        currency: normalizeCurrency(lineItem.currency, quotation.currency),
        baseCurrencyAmount:
          quotation.exchangeRateUsed == null
            ? null
            : roundMoney(lineItem.lineTotal * quotation.exchangeRateUsed),
        exchangeRateUsed: quotation.exchangeRateUsed ?? null,
        originalUnitPrice: lineItem.originalUnitPrice ?? null,
        originalCurrency: lineItem.originalCurrency ?? null,
      })),
    });

    const updatedQuotation = await this.quotationModel.findOneAndUpdate(
      { id: quotation.id, companyId },
      {
        $set: {
          status: 'Converted',
          convertedOrderId: order.id,
          convertedOrderNumber: order.orderNumber,
          updatedAt: new Date().toISOString(),
        },
      },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updatedQuotation) {
      throw new NotFoundException('Quotation not found.');
    }

    await this.logQuotation(
      updatedQuotation,
      currentUser,
      'quotation.converted',
      'Quotation converted to order',
      `${updatedQuotation.quotationNumber} was converted to ${order.orderNumber}.`,
    );
    await this.activityLogService.createActivity({
      actorUserId: currentUser.id,
      actorName: currentUser.name,
      actionType: 'order.createdFromQuotation',
      title: 'Order created from quotation',
      message: `${order.orderNumber} was created from ${updatedQuotation.quotationNumber}.`,
      entityType: 'order',
      entityId: order.id,
      relatedOrderId: order.id,
      metadata: {
        entityLabel: order.orderNumber,
        quotationNumber: updatedQuotation.quotationNumber,
      },
      companyId,
    });
    await this.notifyManagersAndAdmins(currentUser, updatedQuotation, {
      title: 'Quotation converted',
      message: `${updatedQuotation.quotationNumber} was converted to ${order.orderNumber}.`,
      type: 'quotation.converted',
    });

    return { quotation: updatedQuotation, order };
  }

  private async buildQuotationData(dto: CreateQuotationDto, companyId: number) {
    const customer = await this.customerModel
      .findOne({ id: dto.customerId, companyId })
      .lean();

    if (!customer) {
      throw new NotFoundException('Customer not found.');
    }

    if (customer.status !== 'Active') {
      throw new BadRequestException('Only active customers can be selected.');
    }

    const currency = normalizeCurrency(dto.currency, DEFAULT_CURRENCY);
    const itemIds = dto.lineItems.map((lineItem) => lineItem.itemId);
    const products = await this.productModel
      .find({ companyId, id: { $in: itemIds }, itemType: 'Product' })
      .lean();
    const productById = new Map(products.map((product) => [product.id, product]));

    const lineItems: QuotationLine[] = [];

    for (const lineItem of dto.lineItems) {
      const product = productById.get(lineItem.itemId);

      if (!product) {
        throw new NotFoundException(
          `Product with ID ${lineItem.itemId} was not found.`,
        );
      }

      if (product.status !== 'Active') {
        throw new BadRequestException(`${product.name} is not active.`);
      }

      const quantity = roundQuantityForUnit(lineItem.quantity, product.unit);

      if (!isValidQuantityForUnit(quantity, product.unit)) {
        throw new BadRequestException(
          getQuantityValidationMessage(product.unit),
        );
      }

      const productCurrency = normalizeCurrency(product.priceCurrency, currency);
      const productPrice = roundMoney(Number(product.price ?? 0));
      let unitPrice = lineItem.unitPrice
        ? roundMoney(Number(lineItem.unitPrice))
        : 0;
      let originalUnitPrice = lineItem.originalUnitPrice ?? null;
      let originalCurrency = lineItem.originalCurrency ?? null;
      let priceSource = lineItem.priceSource?.trim() || 'Manual';

      if (unitPrice <= 0) {
        const conversion = await this.exchangeRatesService.convertAmount(
          companyId,
          productPrice,
          productCurrency,
          currency,
          dto.quotationDate,
        );

        if (conversion.rateMissing || conversion.convertedAmount == null) {
          throw new BadRequestException(
            `Exchange rate from ${productCurrency} to ${currency} is missing.`,
          );
        }

        unitPrice = conversion.convertedAmount;
        originalUnitPrice =
          productCurrency === currency ? null : conversion.originalAmount;
        originalCurrency = productCurrency === currency ? null : productCurrency;
        priceSource = productCurrency === currency ? 'Item price' : 'Converted';
      }

      if (unitPrice <= 0) {
        throw new BadRequestException('Unit price must be greater than 0.');
      }

      lineItems.push({
        itemId: product.id,
        itemName: product.name,
        itemType: 'Product',
        sku: product.sku,
        unit: normalizeItemUnit(product.unit),
        quantity,
        unitPrice,
        lineTotal: roundMoney(quantity * unitPrice),
        currency,
        originalUnitPrice,
        originalCurrency: originalCurrency
          ? normalizeCurrency(originalCurrency, productCurrency)
          : null,
        priceSource,
      });
    }

    const subtotal = roundMoney(
      lineItems.reduce((sum, lineItem) => sum + lineItem.lineTotal, 0),
    );
    const discountAmount = roundMoney(Number(dto.discountAmount ?? 0));

    if (discountAmount > subtotal) {
      throw new BadRequestException('Discount cannot be greater than subtotal.');
    }

    const totalAmount = roundMoney(subtotal - discountAmount);
    const conversion = await this.exchangeRatesService.convertToBase(
      companyId,
      totalAmount,
      currency,
      dto.quotationDate,
    );

    return {
      customerId: customer.id,
      customerName: customer.name,
      quotationDate: dto.quotationDate,
      validUntil: dto.validUntil || null,
      currency,
      subtotal,
      discountAmount,
      totalAmount,
      baseCurrency: conversion.baseCurrency,
      baseCurrencyTotal: conversion.baseCurrencyAmount,
      exchangeRateUsed: conversion.exchangeRateUsed,
      missingExchangeRate: conversion.rateMissing,
      missingExchangeRateMessage: conversion.rateMissing
        ? `Exchange rate from ${currency} to ${conversion.baseCurrency} is missing.`
        : null,
      notes: dto.notes?.trim() ?? '',
      terms: dto.terms?.trim() ?? '',
      lineItems,
    };
  }

  private async transitionQuotation(
    id: number,
    currentUser: User,
    status: QuotationStatus,
    setFields: Record<string, unknown>,
    actionType: string,
    title: string,
    requiredCurrentStatus: QuotationStatus,
    note?: string | null,
  ) {
    assertCanEditModule(currentUser, 'quotations');
    this.ensureCanManage(currentUser.role);
    const quotation = await this.getQuotationOrThrow(id, currentUser);
    const companyId = quotation.companyId ?? DEFAULT_COMPANY_ID;

    if (quotation.status !== requiredCurrentStatus) {
      throw new BadRequestException(
        `${title} is only available when the quotation is ${requiredCurrentStatus}.`,
      );
    }

    if (status === 'Sent') {
      this.ensureReadyToSend(quotation);
    }

    const updated = await this.quotationModel.findOneAndUpdate(
      { id, companyId },
      {
        $set: {
          status,
          ...setFields,
          updatedAt: new Date().toISOString(),
        },
      },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updated) {
      throw new NotFoundException('Quotation not found.');
    }

    await this.logQuotation(
      updated,
      currentUser,
      actionType,
      title,
      note?.trim()
        ? `${updated.quotationNumber}: ${note.trim()}`
        : `${updated.quotationNumber} is now ${status}.`,
    );

    return updated;
  }

  private ensureReadyToSend(quotation: Quotation) {
    if (!quotation.customerId) {
      throw new BadRequestException('Customer is required.');
    }

    if (!quotation.lineItems || quotation.lineItems.length === 0) {
      throw new BadRequestException('Add at least one item before sending.');
    }

    for (const lineItem of quotation.lineItems) {
      if (lineItem.quantity <= 0 || lineItem.unitPrice <= 0) {
        throw new BadRequestException(
          'Quotation items must have positive quantities and prices.',
        );
      }
    }
  }

  private async getQuotationOrThrow(id: number, currentUser: User) {
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const quotation = await this.quotationModel.findOne({ id, companyId }).lean();

    if (!quotation) {
      throw new NotFoundException('Quotation not found.');
    }

    return quotation;
  }

  private async logQuotation(
    quotation: Quotation,
    actor: User,
    actionType: string,
    title: string,
    message: string,
  ) {
    await this.activityLogService.createActivity({
      actorUserId: actor.id,
      actorName: actor.name,
      actionType,
      title,
      message,
      entityType: 'quotation',
      entityId: quotation.id,
      metadata: {
        entityLabel: quotation.quotationNumber,
        customerName: quotation.customerName,
        status: quotation.status,
      },
      companyId: quotation.companyId ?? DEFAULT_COMPANY_ID,
    });
  }

  private async notifyCreator(
    actor: User,
    quotation: Quotation,
    input: { title: string; message: string; type: string },
  ) {
    await this.notificationsService.createForRecipients(
      [quotation.createdByUserId],
      {
        ...input,
        actorUserId: actor.id,
        relatedEntityType: 'quotation',
        relatedEntityId: quotation.id,
      },
    );
  }

  private async notifyManagersAndAdmins(
    actor: User,
    quotation: Quotation,
    input: { title: string; message: string; type: string },
  ) {
    const recipients = await this.userModel
      .find({
        companyId: quotation.companyId ?? DEFAULT_COMPANY_ID,
        role: { $in: ['Admin', 'Manager'] },
        status: 'Active',
        id: { $ne: actor.id },
      })
      .select({ id: 1 })
      .lean();

    await this.notificationsService.createForRecipients(
      recipients.map((user) => user.id),
      {
        ...input,
        actorUserId: actor.id,
        relatedEntityType: 'quotation',
        relatedEntityId: quotation.id,
      },
    );
  }

  private mergeNote(note?: string): string | undefined {
    return note?.trim() || undefined;
  }

  private generateQuotationNumber(id: number): string {
    return `QT-${String(id).padStart(4, '0')}`;
  }

  private generateOrderNumber(id: number): string {
    return `ORD-${String(id).padStart(3, '0')}`;
  }

  private ensureCanView(role: string) {
    if (!['Admin', 'Manager', 'Sales', 'Worker'].includes(role)) {
      throw new UnauthorizedException('You cannot view quotations.');
    }
  }

  private ensureCanManage(role: string) {
    if (!['Admin', 'Manager', 'Sales'].includes(role)) {
      throw new UnauthorizedException('You cannot manage quotations.');
    }
  }
}
