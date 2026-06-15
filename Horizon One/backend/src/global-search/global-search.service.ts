import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { canViewModule, ModuleKey } from '../accessibility/accessibility.util';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import { Customer } from '../customers/schemas/customer.schema';
import { FinancialRecord } from '../financial-records/schemas/financial-record.schema';
import { InventoryMovement } from '../inventory-movements/schemas/inventory-movement.schema';
import { Order } from '../orders/schemas/order.schema';
import { Product } from '../products/schemas/product.schema';
import { ProductionJob } from '../production-jobs/schemas/production-job.schema';
import { PurchaseOrder } from '../purchase-orders/schemas/purchase-order.schema';
import { Quotation } from '../quotations/schemas/quotation.schema';
import { AppRequest } from '../requests/schemas/request.schema';
import { CustomerReturn } from '../returns/schemas/return.schema';
import { Shipment } from '../shipments/schemas/shipment.schema';
import { StockLocation } from '../stock-locations/schemas/stock-location.schema';
import { StockTransfer } from '../stock-locations/schemas/stock-transfer.schema';
import { Supplier } from '../suppliers/schemas/supplier.schema';
import { Task } from '../tasks/schemas/task.schema';
import { User } from '../users/schemas/user.schema';

type SearchResult = {
  id: number;
  title: string;
  subtitle: string;
  status?: string;
  date?: string | null;
  route: string;
  entityType: string;
  matchedField?: string;
};

type SearchGroup = {
  moduleKey: string;
  moduleLabel: string;
  results: SearchResult[];
};

type SearchResponse = {
  query: string;
  minLength: number;
  limitPerModule: number;
  groups: SearchGroup[];
};

type SearchConfig<T> = {
  moduleKey?: ModuleKey;
  moduleLabel: string;
  entityType: string;
  route: string;
  model: Model<T>;
  fields: string[];
  extraFilter?: Record<string, unknown>;
  map: (record: T) => SearchResult;
};

const MIN_QUERY_LENGTH = 2;
const LIMIT_PER_MODULE = 6;
const FILTERED_LIMIT_PER_MODULE = 12;
const SEARCHABLE_MODULES = new Set([
  'all',
  'customers',
  'orders',
  'quotations',
  'shipments',
  'returns',
  'items',
  'stockLocations',
  'stockTransfers',
  'productionJobs',
  'tasks',
  'purchaseOrders',
  'suppliers',
  'financialRecords',
  'stockHistory',
  'requests',
  'users',
]);

@Injectable()
export class GlobalSearchService {
  constructor(
    @InjectModel(Customer.name) private readonly customerModel: Model<Customer>,
    @InjectModel(FinancialRecord.name) private readonly financialRecordModel: Model<FinancialRecord>,
    @InjectModel(InventoryMovement.name) private readonly inventoryMovementModel: Model<InventoryMovement>,
    @InjectModel(Order.name) private readonly orderModel: Model<Order>,
    @InjectModel(Product.name) private readonly productModel: Model<Product>,
    @InjectModel(ProductionJob.name) private readonly productionJobModel: Model<ProductionJob>,
    @InjectModel(PurchaseOrder.name) private readonly purchaseOrderModel: Model<PurchaseOrder>,
    @InjectModel(Quotation.name) private readonly quotationModel: Model<Quotation>,
    @InjectModel(AppRequest.name) private readonly requestModel: Model<AppRequest>,
    @InjectModel(CustomerReturn.name) private readonly returnModel: Model<CustomerReturn>,
    @InjectModel(Shipment.name) private readonly shipmentModel: Model<Shipment>,
    @InjectModel(StockLocation.name) private readonly stockLocationModel: Model<StockLocation>,
    @InjectModel(StockTransfer.name) private readonly stockTransferModel: Model<StockTransfer>,
    @InjectModel(Supplier.name) private readonly supplierModel: Model<Supplier>,
    @InjectModel(Task.name) private readonly taskModel: Model<Task>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
  ) {}

  async search(currentUser: User, rawQuery: string, rawModule = 'all'): Promise<SearchResponse> {
    const query = String(rawQuery ?? '').trim();
    const requestedModule = this.normalizeModuleFilter(rawModule);
    const limit = requestedModule === 'all' ? LIMIT_PER_MODULE : FILTERED_LIMIT_PER_MODULE;

    if (query.length < MIN_QUERY_LENGTH) {
      return {
        query,
        minLength: MIN_QUERY_LENGTH,
        limitPerModule: limit,
        groups: [],
      };
    }

    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const regex = new RegExp(this.escapeRegex(query), 'i');
    const configs = this.buildSearchConfigs(currentUser, companyId).filter((config) => {
      if (requestedModule === 'all') {
        return true;
      }

      return (config.moduleKey ?? 'requests') === requestedModule;
    });
    const groups = await Promise.all(
      configs.map((config) => this.searchConfig(config, companyId, regex, query, limit)),
    );

    return {
      query,
      minLength: MIN_QUERY_LENGTH,
      limitPerModule: limit,
      groups: groups.filter((group) => group.results.length > 0),
    };
  }

  private buildSearchConfigs(currentUser: User, companyId: number): SearchConfig<any>[] {
    const configs: SearchConfig<any>[] = [
      {
        moduleKey: 'customers',
        moduleLabel: 'Customers',
        entityType: 'customer',
        route: '/customers',
        model: this.customerModel,
        fields: ['name', 'surname', 'companyName', 'email', 'phone', 'labels'],
        map: (customer: Customer) => ({
          id: customer.id,
          title: this.joinTitle([customer.name, customer.surname]) || customer.companyName || `Customer #${customer.id}`,
          subtitle: this.joinTitle([customer.companyName, customer.email, customer.phone]),
          status: customer.status,
          route: '/customers',
          entityType: 'customer',
        }),
      },
      {
        moduleKey: 'orders',
        moduleLabel: 'Orders',
        entityType: 'order',
        route: '/orders',
        model: this.orderModel,
        fields: ['orderNumber', 'customerName', 'status', 'items.productName', 'items.sku'],
        map: (order: Order) => ({
          id: order.id,
          title: order.orderNumber,
          subtitle: this.joinTitle([order.customerName, this.itemNames(order.items)]),
          status: order.status,
          date: order.orderDate,
          route: '/orders',
          entityType: 'order',
        }),
      },
      {
        moduleKey: 'quotations',
        moduleLabel: 'Quotations',
        entityType: 'quotation',
        route: '/quotations',
        model: this.quotationModel,
        fields: ['quotationNumber', 'customerName', 'status', 'lineItems.itemName', 'lineItems.sku'],
        map: (quotation: Quotation) => ({
          id: quotation.id,
          title: quotation.quotationNumber,
          subtitle: this.joinTitle([quotation.customerName, this.itemNames(quotation.lineItems, 'itemName')]),
          status: quotation.status,
          date: quotation.quotationDate,
          route: '/quotations',
          entityType: 'quotation',
        }),
      },
      {
        moduleKey: 'shipments',
        moduleLabel: 'Shipments',
        entityType: 'shipment',
        route: '/shipments',
        model: this.shipmentModel,
        fields: ['shipmentNumber', 'orderNumber', 'customerName', 'status', 'carrierName', 'trackingNumber'],
        map: (shipment: Shipment) => ({
          id: shipment.id,
          title: shipment.shipmentNumber,
          subtitle: this.joinTitle([shipment.orderNumber, shipment.customerName, shipment.carrierName]),
          status: shipment.status,
          date: shipment.plannedShipDate ?? shipment.createdAt,
          route: '/shipments',
          entityType: 'shipment',
        }),
      },
      {
        moduleKey: 'returns',
        moduleLabel: 'Returns',
        entityType: 'return',
        route: '/returns',
        model: this.returnModel,
        fields: ['returnNumber', 'orderNumber', 'customerName', 'status', 'reason', 'lineItems.itemName', 'lineItems.sku'],
        map: (customerReturn: CustomerReturn) => ({
          id: customerReturn.id,
          title: customerReturn.returnNumber,
          subtitle: this.joinTitle([customerReturn.orderNumber, customerReturn.customerName, customerReturn.reason]),
          status: customerReturn.status,
          date: customerReturn.createdAt,
          route: '/returns',
          entityType: 'return',
        }),
      },
      {
        moduleKey: 'items',
        moduleLabel: 'Items',
        entityType: 'item',
        route: '/items',
        model: this.productModel,
        fields: ['name', 'sku', 'itemType', 'category', 'description', 'status'],
        map: (item: Product) => ({
          id: item.id,
          title: item.name,
          subtitle: this.joinTitle([item.sku, item.itemType, item.category]),
          status: item.status,
          route: '/items',
          entityType: 'item',
        }),
      },
      {
        moduleKey: 'stockLocations',
        moduleLabel: 'Stock Locations',
        entityType: 'stockLocation',
        route: '/stock-locations',
        model: this.stockLocationModel,
        fields: ['name', 'code', 'state', 'country', 'address', 'phone', 'labels', 'status'],
        map: (location: StockLocation) => ({
          id: location.id,
          title: location.name,
          subtitle: this.joinTitle([location.code, location.state, location.country, location.address]),
          status: location.status,
          date: location.createdAt,
          route: '/stock-locations',
          entityType: 'stockLocation',
        }),
      },
      {
        moduleKey: 'stockTransfers',
        moduleLabel: 'Stock Transfers',
        entityType: 'stockTransfer',
        route: '/stock-transfers',
        model: this.stockTransferModel,
        fields: ['itemName', 'fromLocationName', 'toLocationName', 'reason', 'status'],
        map: (transfer: StockTransfer) => ({
          id: transfer.id,
          title: `Transfer #${transfer.id}`,
          subtitle: this.joinTitle([transfer.itemName, transfer.fromLocationName, transfer.toLocationName]),
          status: transfer.status,
          date: transfer.createdAt,
          route: '/stock-transfers',
          entityType: 'stockTransfer',
        }),
      },
      {
        moduleKey: 'productionJobs',
        moduleLabel: 'Production Jobs',
        entityType: 'productionJob',
        route: '/production-jobs',
        model: this.productionJobModel,
        fields: [
          'jobNumber',
          'orderNumber',
          'customerName',
          'status',
          'materialSourceLocationName',
          'outputLocationName',
          'outputLines.itemName',
          'outputLines.sku',
        ],
        map: (job: ProductionJob) => ({
          id: job.id,
          title: job.jobNumber,
          subtitle: this.joinTitle([job.orderNumber, job.customerName, this.itemNames(job.outputLines)]),
          status: job.status,
          date: job.dueDate,
          route: '/production-jobs',
          entityType: 'productionJob',
        }),
      },
      {
        moduleKey: 'tasks',
        moduleLabel: 'Tasks',
        entityType: 'task',
        route: '/tasks',
        model: this.taskModel,
        fields: ['title', 'description', 'status', 'priority'],
        extraFilter:
          currentUser.role === 'Admin'
            ? undefined
            : {
                $or: [
                  { assignedByUserId: currentUser.id },
                  { assignedUserId: currentUser.id },
                ],
              },
        map: (task: Task) => ({
          id: task.id,
          title: task.title,
          subtitle: this.joinTitle([task.description, task.priority]),
          status: task.status,
          date: task.dueDate,
          route: '/tasks',
          entityType: 'task',
        }),
      },
      {
        moduleKey: 'purchaseOrders',
        moduleLabel: 'Purchase Orders',
        entityType: 'purchaseOrder',
        route: '/purchase-orders',
        model: this.purchaseOrderModel,
        fields: ['purchaseOrderNumber', 'supplierName', 'status', 'lineItems.materialName', 'lineItems.sku', 'receivingLocationName'],
        map: (purchaseOrder: PurchaseOrder) => ({
          id: purchaseOrder.id,
          title: purchaseOrder.purchaseOrderNumber,
          subtitle: this.joinTitle([
            purchaseOrder.supplierName,
            purchaseOrder.receivingLocationName,
            this.itemNames(purchaseOrder.lineItems, 'materialName'),
          ]),
          status: purchaseOrder.status,
          date: purchaseOrder.orderDate,
          route: '/purchase-orders',
          entityType: 'purchaseOrder',
        }),
      },
      {
        moduleKey: 'suppliers',
        moduleLabel: 'Suppliers',
        entityType: 'supplier',
        route: '/suppliers',
        model: this.supplierModel,
        fields: ['name', 'contactPerson', 'email', 'phone', 'notes', 'status'],
        map: (supplier: Supplier) => ({
          id: supplier.id,
          title: supplier.name,
          subtitle: this.joinTitle([supplier.contactPerson, supplier.email, supplier.phone]),
          status: supplier.status,
          route: '/suppliers',
          entityType: 'supplier',
        }),
      },
      {
        moduleKey: 'financialRecords',
        moduleLabel: 'Financial Records',
        entityType: 'financialRecord',
        route: '/financial-records',
        model: this.financialRecordModel,
        fields: ['recordNumber', 'title', 'category', 'type', 'direction', 'status', 'sourceNumber', 'customerName', 'supplierName'],
        map: (record: FinancialRecord) => ({
          id: record.id,
          title: record.recordNumber,
          subtitle: this.joinTitle([record.title, record.category, `${record.amount} ${record.currency}`]),
          status: record.status,
          date: record.recordDate,
          route: '/financial-records',
          entityType: 'financialRecord',
        }),
      },
      {
        moduleKey: 'stockHistory',
        moduleLabel: 'Stock History',
        entityType: 'stockHistory',
        route: '/stock-history',
        model: this.inventoryMovementModel,
        fields: [
          'itemName',
          'movementType',
          'reason',
          'message',
          'locationName',
          'fromLocationName',
          'toLocationName',
          'actorName',
        ],
        map: (movement: InventoryMovement) => ({
          id: movement.id,
          title: `${movement.movementType} #${movement.id}`,
          subtitle: this.joinTitle([movement.itemName, movement.locationName, movement.fromLocationName, movement.toLocationName]),
          date: movement.createdAt,
          route: '/stock-history',
          entityType: 'stockHistory',
        }),
      },
      {
        moduleLabel: 'Requests',
        entityType: 'request',
        route: '/requests',
        model: this.requestModel,
        fields: [
          'title',
          'type',
          'status',
          'message',
          'relatedEntityType',
          'relatedTaskTitle',
          'relatedOrderNumber',
          'relatedProductionJobNumber',
        ],
        extraFilter:
          currentUser.role === 'Admin'
            ? undefined
            : {
                $or: [
                  { requesterUserId: currentUser.id },
                  { targetUserId: currentUser.id },
                ],
              },
        map: (request: AppRequest) => ({
          id: request.id,
          title: request.title,
          subtitle: this.joinTitle([request.type, request.relatedEntityType, request.message]),
          status: request.status,
          date: request.createdAt,
          route: '/requests',
          entityType: 'request',
        }),
      },
      {
        moduleKey: 'users',
        moduleLabel: 'Users',
        entityType: 'user',
        route: '/users',
        model: this.userModel,
        fields: ['name', 'email', 'role', 'status'],
        map: (user: User) => ({
          id: user.id,
          title: user.name,
          subtitle: this.joinTitle([user.email, user.isOwner ? 'Owner' : user.role]),
          status: user.status,
          route: '/users',
          entityType: 'user',
        }),
      },
    ];

    return configs.filter((config) => {
      if (!config.moduleKey) {
        return true;
      }

      if (config.moduleKey === 'users' && currentUser.role !== 'Admin') {
        return false;
      }

      return canViewModule(currentUser, config.moduleKey);
    });
  }

  private async searchConfig<T>(
    config: SearchConfig<T>,
    companyId: number,
    regex: RegExp,
    query: string,
    limit: number,
  ): Promise<SearchGroup> {
    try {
      const textFilter: Record<string, unknown> = {
        companyId,
        $or: config.fields.map((field) => ({ [field]: regex })),
      };
      const filter = config.extraFilter
        ? { $and: [textFilter, config.extraFilter] }
        : textFilter;
      const results = await config.model
        .find(filter)
        .sort({ id: -1 })
        .limit(limit * 3)
        .lean();

      return {
        moduleKey: config.moduleKey ?? 'requests',
        moduleLabel: config.moduleLabel,
        results: results
          .map((record) => config.map(record as T))
          .sort((first, second) => this.rankResult(first, query) - this.rankResult(second, query))
          .slice(0, limit),
      };
    } catch {
      return {
        moduleKey: config.moduleKey ?? 'requests',
        moduleLabel: config.moduleLabel,
        results: [],
      };
    }
  }

  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  private normalizeModuleFilter(value: string): string {
    const module = String(value ?? 'all').trim();

    return SEARCHABLE_MODULES.has(module) ? module : 'all';
  }

  private rankResult(result: SearchResult, query: string): number {
    const normalizedQuery = query.toLowerCase();
    const title = String(result.title ?? '').toLowerCase();
    const subtitle = String(result.subtitle ?? '').toLowerCase();

    if (title === normalizedQuery) {
      return 0;
    }

    if (title.startsWith(normalizedQuery)) {
      return 1;
    }

    if (title.includes(normalizedQuery)) {
      return 2;
    }

    if (subtitle.includes(normalizedQuery)) {
      return 3;
    }

    return 4;
  }

  private joinTitle(values: Array<string | number | null | undefined>): string {
    return values
      .map((value) => String(value ?? '').trim())
      .filter(Boolean)
      .join(' - ');
  }

  private itemNames(items: unknown, field = 'itemName'): string {
    if (!Array.isArray(items)) {
      return '';
    }

    return items
      .map((item) => String((item as Record<string, unknown>)[field] ?? ''))
      .filter(Boolean)
      .slice(0, 3)
      .join(', ');
  }
}
