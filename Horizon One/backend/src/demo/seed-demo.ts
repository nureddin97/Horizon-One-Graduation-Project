import { connect, connection, Model } from 'mongoose';
import { PasswordService } from '../auth/password.service';
import {
  ActivityLog,
  ActivityLogSchema,
} from '../activity-log/schemas/activity-log.schema';
import { Company, CompanySchema } from '../companies/schemas/company.schema';
import { Counter, CounterSchema } from '../counters/schemas/counter.schema';
import { Customer, CustomerSchema } from '../customers/schemas/customer.schema';
import {
  ExchangeRate,
  ExchangeRateSchema,
} from '../exchange-rates/schemas/exchange-rate.schema';
import {
  FinancialRecord,
  FinancialRecordSchema,
} from '../financial-records/schemas/financial-record.schema';
import {
  InventoryMovement,
  InventoryMovementSchema,
} from '../inventory-movements/schemas/inventory-movement.schema';
import {
  MaterialRequirement,
  MaterialRequirementSchema,
} from '../material-requirements/schemas/material-requirement.schema';
import {
  MaterialStockMovement,
  MaterialStockMovementSchema,
} from '../material-stock-movements/schemas/material-stock-movement.schema';
import {
  Notification,
  NotificationSchema,
} from '../notifications/schemas/notification.schema';
import { Order, OrderSchema } from '../orders/schemas/order.schema';
import { Quotation, QuotationSchema } from '../quotations/schemas/quotation.schema';
import { Shipment, ShipmentSchema } from '../shipments/schemas/shipment.schema';
import {
  ProductStockMovement,
  ProductStockMovementSchema,
} from '../product-stock-movements/schemas/product-stock-movement.schema';
import { Product, ProductSchema } from '../products/schemas/product.schema';
import {
  PriceHistory,
  PriceHistorySchema,
} from '../price-history/schemas/price-history.schema';
import {
  ProductionJob,
  ProductionJobSchema,
} from '../production-jobs/schemas/production-job.schema';
import {
  PurchaseOrder,
  PurchaseOrderSchema,
} from '../purchase-orders/schemas/purchase-order.schema';
import {
  CustomerReturn,
  CustomerReturnSchema,
} from '../returns/schemas/return.schema';
import {
  AppRequest,
  AppRequestSchema,
} from '../requests/schemas/request.schema';
import {
  SupplierMaterialLink,
  SupplierMaterialLinkSchema,
} from '../supplier-material-links/schemas/supplier-material-link.schema';
import {
  StockBalance,
  StockBalanceSchema,
} from '../stock-locations/schemas/stock-balance.schema';
import {
  StockLocation,
  StockLocationSchema,
} from '../stock-locations/schemas/stock-location.schema';
import {
  StockTransfer,
  StockTransferSchema,
} from '../stock-locations/schemas/stock-transfer.schema';
import { Supplier, SupplierSchema } from '../suppliers/schemas/supplier.schema';
import { Task, TaskSchema } from '../tasks/schemas/task.schema';
import { User, UserSchema } from '../users/schemas/user.schema';

const DEFAULT_MONGO_URI = 'mongodb://127.0.0.1:27017/horizon-one';
const DEMO_PASSWORD = 'Demo123!';

type AppModels = {
  companies: Model<Company>;
  users: Model<User>;
  customers: Model<Customer>;
  items: Model<Product>;
  priceHistories: Model<PriceHistory>;
  suppliers: Model<Supplier>;
  supplierMaterialLinks: Model<SupplierMaterialLink>;
  exchangeRates: Model<ExchangeRate>;
  financialRecords: Model<FinancialRecord>;
  stockLocations: Model<StockLocation>;
  stockBalances: Model<StockBalance>;
  stockTransfers: Model<StockTransfer>;
  materialRequirements: Model<MaterialRequirement>;
  orders: Model<Order>;
  quotations: Model<Quotation>;
  shipments: Model<Shipment>;
  productionJobs: Model<ProductionJob>;
  tasks: Model<Task>;
  purchaseOrders: Model<PurchaseOrder>;
  returns: Model<CustomerReturn>;
  notifications: Model<Notification>;
  requests: Model<AppRequest>;
  activityLogs: Model<ActivityLog>;
  inventoryMovements: Model<InventoryMovement>;
  materialStockMovements: Model<MaterialStockMovement>;
  productStockMovements: Model<ProductStockMovement>;
  counters: Model<Counter>;
};

type DemoData = {
  companies: Company[];
  users: User[];
  customers: Customer[];
  items: Product[];
  priceHistories: PriceHistory[];
  suppliers: Supplier[];
  supplierMaterialLinks: SupplierMaterialLink[];
  exchangeRates: ExchangeRate[];
  financialRecords: FinancialRecord[];
  stockLocations: StockLocation[];
  stockBalances: StockBalance[];
  stockTransfers: StockTransfer[];
  materialRequirements: MaterialRequirement[];
  orders: Order[];
  quotations: Quotation[];
  shipments: Shipment[];
  productionJobs: ProductionJob[];
  tasks: Task[];
  purchaseOrders: PurchaseOrder[];
  returns: CustomerReturn[];
  notifications: Notification[];
  requests: AppRequest[];
  activityLogs: ActivityLog[];
  inventoryMovements: InventoryMovement[];
  materialStockMovements: MaterialStockMovement[];
  productStockMovements: ProductStockMovement[];
  counters: Counter[];
};

function isoDate(offsetDays = 0): string {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

function isoDateTime(offsetDays = 0, hour = 10): string {
  const date = new Date();
  date.setHours(hour, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString();
}

function orderItem(
  product: Product,
  quantity: number,
): {
  productId: number;
  productName: string;
  sku: string;
  productUnit: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
} {
  return {
    productId: product.id,
    productName: product.name,
    sku: product.sku,
    productUnit: product.unit,
    quantity,
    unitPrice: product.price,
    lineTotal: quantity * product.price,
  };
}

function purchaseLine(
  material: Product,
  quantity: number,
  receivedQuantity: number,
  unitPrice: number,
) {
  return {
    materialItemId: material.id,
    materialName: material.name,
    sku: material.sku,
    materialUnit: material.unit,
    quantity,
    receivedQuantity,
    unitPrice,
    lineTotal: quantity * unitPrice,
  };
}

async function buildDemoData(): Promise<DemoData> {
  const passwordHash = await new PasswordService().hashPassword(DEMO_PASSWORD);
  const companies: Company[] = [
    {
      id: 1,
      name: 'Horizon One Demo Company',
      slug: 'horizon-one-demo',
      status: 'Trial',
      subscriptionPlan: 'Free Trial',
      subscriptionStatus: 'Trial',
      trialEndsAt: isoDateTime(30, 12),
      subscriptionEndsAt: null,
      createdAt: isoDateTime(-30, 9),
      createdByUserId: 1,
      baseCurrency: 'TRY',
      settings: {
        customerLabels: [
          { label: 'VIP', color: '#7c3aed' },
          { label: 'Important', color: '#b45309' },
          { label: 'Wholesale', color: '#1d4ed8' },
          { label: 'Retail', color: '#0f766e' },
          { label: 'Late payer', color: '#b42318' },
          { label: 'Frequent buyer', color: '#15803d' },
          { label: 'New customer', color: '#475467' },
        ],
        locationLabels: [
          { id: 1, companyId: 1, label: 'Warehouse', color: '#1d4ed8', createdAt: isoDateTime(-30, 9), updatedAt: isoDateTime(-30, 9) },
          { id: 2, companyId: 1, label: 'Store', color: '#0f766e', createdAt: isoDateTime(-30, 9), updatedAt: isoDateTime(-30, 9) },
          { id: 3, companyId: 1, label: 'Workshop', color: '#b45309', createdAt: isoDateTime(-30, 9), updatedAt: isoDateTime(-30, 9) },
          { id: 4, companyId: 1, label: 'Showroom', color: '#7c3aed', createdAt: isoDateTime(-30, 9), updatedAt: isoDateTime(-30, 9) },
          { id: 5, companyId: 1, label: 'Factory', color: '#b42318', createdAt: isoDateTime(-30, 9), updatedAt: isoDateTime(-30, 9) },
        ],
      },
    },
    {
      id: 2,
      name: 'Second Demo Company',
      slug: 'second-demo-company',
      status: 'Trial',
      subscriptionPlan: 'Free Trial',
      subscriptionStatus: 'Trial',
      trialEndsAt: isoDateTime(30, 12),
      subscriptionEndsAt: null,
      createdAt: isoDateTime(-10, 9),
      createdByUserId: 6,
      baseCurrency: 'TRY',
      settings: {},
    },
  ];

  const users: User[] = [
    {
      id: 1,
      companyId: 1,
      name: 'Aylin Admin',
      email: 'admin@horizon-one.demo',
      role: 'Admin',
      isOwner: true,
      status: 'Active',
      assignedLocationIds: [],
      assignedLocations: [],
      accessibility: [],
      passwordHash,
    },
    {
      id: 2,
      companyId: 1,
      name: 'Murat Manager',
      email: 'manager@horizon-one.demo',
      role: 'Manager',
      status: 'Active',
      assignedLocationIds: [],
      assignedLocations: [],
      accessibility: [],
      passwordHash,
    },
    {
      id: 3,
      companyId: 1,
      name: 'Selin Sales',
      email: 'sales@horizon-one.demo',
      role: 'Sales',
      status: 'Active',
      assignedLocationIds: [1801],
      assignedLocations: [{ id: 1801, name: 'Main Warehouse' }],
      accessibility: [],
      passwordHash,
    },
    {
      id: 4,
      companyId: 1,
      name: 'Emre Worker',
      email: 'worker@horizon-one.demo',
      role: 'Worker',
      status: 'Active',
      assignedLocationIds: [1802],
      assignedLocations: [{ id: 1802, name: 'Production Area' }],
      accessibility: [],
      passwordHash,
    },
    {
      id: 5,
      companyId: 1,
      name: 'Deniz Worker',
      email: 'deniz.worker@horizon-one.demo',
      role: 'Worker',
      status: 'Active',
      assignedLocationIds: [1801, 1802],
      assignedLocations: [
        { id: 1801, name: 'Main Warehouse' },
        { id: 1802, name: 'Production Area' },
      ],
      accessibility: [{ moduleKey: 'suppliers', accessLevel: 'noAccess' }],
      passwordHash,
    },
    {
      id: 6,
      companyId: 2,
      name: 'Second Company Admin',
      email: 'second.admin@horizon-one.demo',
      role: 'Admin',
      isOwner: true,
      status: 'Active',
      assignedLocationIds: [],
      assignedLocations: [],
      accessibility: [],
      passwordHash,
    },
  ];

  const customers: Customer[] = [
    {
      id: 101,
      companyId: 1,
      name: 'Elif',
      surname: 'Kaya',
      customerType: 'Company',
      companyName: 'Kaya Design Studio',
      taxNumber: 'TR-KAYA-101',
      email: 'elif.kaya@example.com',
      phone: '+90 532 100 10 10',
      secondaryPhone: '+90 212 100 10 10',
      company: 'Kaya Design Studio',
      website: 'https://kaya-design.example',
      notes: 'Prefers delivery to the studio reception desk.',
      labels: ['VIP', 'Wholesale', 'Frequent buyer'],
      defaultPaymentTerms: 'Net 15',
      addresses: [
        {
          title: 'Studio',
          address: 'Tesvikiye Cd. No: 18',
          state: 'Istanbul',
          country: 'Turkey',
          phone: '+90 532 100 10 10',
          isDefault: true,
        },
        {
          title: 'Warehouse',
          address: 'Maslak Depo Sk. No: 4',
          state: 'Istanbul',
          country: 'Turkey',
          phone: '+90 532 100 10 11',
          isDefault: false,
        },
      ],
      status: 'Active',
      createdByUserId: 3,
    },
    {
      id: 102,
      companyId: 1,
      name: 'Kerem',
      surname: 'Yilmaz',
      customerType: 'Company',
      companyName: 'Northwind Offices',
      taxNumber: 'TR-NORTH-102',
      email: 'kerem.yilmaz@example.com',
      phone: '+90 533 200 20 20',
      company: 'Northwind Offices',
      notes: 'Office furniture buyer with repeat seasonal orders.',
      labels: ['Wholesale', 'New customer', 'Important'],
      defaultPaymentTerms: 'Net 30',
      addresses: [
        {
          title: 'Main office',
          address: 'Buyukdere Cd. No: 82',
          state: 'Istanbul',
          country: 'Turkey',
          phone: '+90 533 200 20 20',
          isDefault: true,
        },
      ],
      status: 'Active',
      createdByUserId: 3,
    },
    {
      id: 103,
      companyId: 1,
      name: 'Zeynep',
      surname: 'Arslan',
      customerType: 'Individual',
      companyName: '',
      email: 'zeynep.arslan@example.com',
      phone: '+90 534 300 30 30',
      company: 'Arslan Co-working',
      notes: 'Individual buyer for co-working room upgrades.',
      labels: ['Retail', 'Frequent buyer'],
      defaultPaymentTerms: 'Prepaid',
      addresses: [
        {
          title: 'Co-working',
          address: 'Alsancak Mah. Kultur Sk. No: 7',
          state: 'Izmir',
          country: 'Turkey',
          phone: '+90 534 300 30 30',
          isDefault: true,
        },
      ],
      status: 'Active',
      createdByUserId: 1,
    },
    {
      id: 104,
      companyId: 1,
      name: 'Mina',
      surname: 'Demir',
      customerType: 'Individual',
      companyName: '',
      email: 'mina.demir@example.com',
      phone: '+90 535 400 40 40',
      company: '',
      notes: 'Inactive example customer kept for CRM filtering.',
      labels: ['Late payer'],
      defaultPaymentTerms: '',
      addresses: [
        {
          title: 'Home',
          address: 'Cankaya Mah. Park Sk. No: 9',
          state: 'Ankara',
          country: 'Turkey',
          phone: '+90 535 400 40 40',
          isDefault: true,
        },
      ],
      status: 'Inactive',
      createdByUserId: 3,
    },
  ];

  const items: Product[] = [
    {
      id: 201,
      name: 'Modular Desk',
      description: 'Height-adjustable office desk for customer orders.',
      itemType: 'Product',
      sku: 'PRD-DESK-001',
      category: 'Office Furniture',
      unit: 'pcs',
      price: 4200,
      stock: 13,
      minimumStockLevel: 5,
      status: 'Active',
    },
    {
      id: 202,
      name: 'Storage Cabinet',
      description: 'Two-door cabinet with drawer rails.',
      itemType: 'Product',
      sku: 'PRD-CAB-002',
      category: 'Office Furniture',
      unit: 'pcs',
      price: 3500,
      stock: 0,
      minimumStockLevel: 4,
      status: 'Out of Stock',
    },
    {
      id: 203,
      name: 'Meeting Table',
      description: 'Large meeting table with steel frame.',
      itemType: 'Product',
      sku: 'PRD-TBL-003',
      category: 'Meeting Room',
      unit: 'pcs',
      price: 6800,
      stock: 3,
      minimumStockLevel: 5,
      status: 'Active',
    },
    {
      id: 204,
      name: 'Oak Board',
      description: 'Finished oak board used in desk and table production.',
      itemType: 'Material',
      sku: 'MAT-OAK-010',
      category: 'Wood',
      unit: 'm',
      price: 620,
      stock: 18,
      minimumStockLevel: 15,
      status: 'Active',
    },
    {
      id: 205,
      name: 'Steel Frame',
      description: 'Steel frame set used for desks and meeting tables.',
      itemType: 'Material',
      sku: 'MAT-STL-020',
      category: 'Metal',
      unit: 'pcs',
      price: 780,
      stock: 4,
      minimumStockLevel: 10,
      status: 'Active',
    },
    {
      id: 206,
      name: 'Drawer Rail',
      description: 'Drawer rail set used in cabinet production.',
      itemType: 'Material',
      sku: 'MAT-RAIL-030',
      category: 'Hardware',
      unit: 'pack',
      price: 140,
      stock: 4,
      minimumStockLevel: 8,
      status: 'Active',
    },
    {
      id: 207,
      name: 'Clear Varnish',
      description: 'Protective finish for wood products.',
      itemType: 'Material',
      sku: 'MAT-VAR-040',
      category: 'Finish',
      unit: 'L',
      price: 260,
      stock: 6,
      minimumStockLevel: 5,
      status: 'Active',
    },
    {
      id: 208,
      name: 'Packaging Kit',
      description: 'Packaging set for finished products.',
      itemType: 'Material',
      sku: 'MAT-PKG-050',
      category: 'Packaging',
      unit: 'pcs',
      price: 45,
      stock: 40,
      minimumStockLevel: 20,
      status: 'Active',
    },
    {
      id: 209,
      name: 'Screw Pack',
      description: 'Mixed screw pack for assembly.',
      itemType: 'Material',
      sku: 'MAT-SCR-060',
      category: 'Hardware',
      unit: 'box',
      price: 95,
      stock: 2,
      minimumStockLevel: 5,
      status: 'Active',
    },
    {
      id: 210,
      name: 'Edge Banding',
      description: 'Edge banding roll used in cabinet finishing.',
      itemType: 'Material',
      sku: 'MAT-EDGE-070',
      category: 'Finish',
      unit: 'm',
      price: 180,
      stock: 0,
      minimumStockLevel: 3,
      status: 'Out of Stock',
    },
  ];

  items.forEach((item) => {
    item.priceCurrency = item.priceCurrency ?? 'TRY';
  });

  const stockLocations: StockLocation[] = [
    {
      id: 1801,
      companyId: 1,
      name: 'Main Warehouse',
      code: 'MAIN',
      country: 'Turkey',
      state: 'Istanbul',
      address: 'Istanbul Industrial Zone',
      phone: '+90 212 555 18 01',
      notes: 'Default stock location.',
      labels: ['Warehouse', 'Showroom'],
      isDefault: true,
      status: 'Active',
      createdByUserId: 1,
      createdAt: isoDateTime(-30, 9),
    },
    {
      id: 1802,
      companyId: 1,
      name: 'Production Area',
      code: 'PROD',
      country: 'Turkey',
      state: 'Bursa',
      address: 'Organized Industrial Workshop 4',
      phone: '+90 224 555 18 02',
      notes: 'Used for production material flow.',
      labels: ['Factory', 'Workshop'],
      isDefault: false,
      status: 'Active',
      createdByUserId: 2,
      createdAt: isoDateTime(-20, 9),
    },
    {
      id: 1803,
      companyId: 2,
      name: 'Main Warehouse',
      code: 'MAIN',
      country: 'Turkey',
      state: 'Ankara',
      address: 'Central storage area',
      phone: '+90 312 555 18 03',
      notes: 'Default stock location.',
      labels: ['Warehouse'],
      isDefault: true,
      status: 'Active',
      createdByUserId: 6,
      createdAt: isoDateTime(-10, 9),
    },
  ];

  const stockBalances: StockBalance[] = items.map((item, index) => ({
    id: 1901 + index,
    companyId: 1,
    itemId: item.id,
    locationId: 1801,
    quantity: item.stock,
    updatedAt: isoDateTime(-1, 9),
  }));

  const stockTransfers: StockTransfer[] = [
    {
      id: 2001,
      companyId: 1,
      itemId: 208,
      itemName: 'Packaging Kit',
      itemUnit: 'pcs',
      fromLocationId: 1801,
      fromLocationName: 'Main Warehouse',
      toLocationId: 1802,
      toLocationName: 'Production Area',
      quantity: 5,
      reason: 'Prepare packaging near production.',
      createdByUserId: 2,
      createdByName: 'Murat Manager',
      createdAt: isoDateTime(-2, 11),
    },
  ];

  const productById = new Map(items.map((item) => [item.id, item]));
  const priceHistories: PriceHistory[] = [
    {
      id: 1701,
      companyId: 1,
      itemId: 201,
      itemName: 'Modular Desk',
      itemType: 'Product',
      priceType: 'Selling Price',
      price: 3900,
      effectiveFrom: isoDateTime(-20, 9),
      effectiveTo: isoDateTime(-7, 9),
      isCurrent: false,
      reason: 'Launch price',
      createdByUserId: 1,
      createdByName: 'Aylin Admin',
      createdAt: isoDateTime(-20, 9),
    },
    {
      id: 1702,
      companyId: 1,
      itemId: 201,
      itemName: 'Modular Desk',
      itemType: 'Product',
      priceType: 'Selling Price',
      price: 4200,
      effectiveFrom: isoDateTime(-7, 9),
      effectiveTo: null,
      isCurrent: true,
      reason: 'Supplier cost increased',
      createdByUserId: 2,
      createdByName: 'Murat Manager',
      createdAt: isoDateTime(-7, 9),
    },
    {
      id: 1703,
      companyId: 1,
      itemId: 204,
      itemName: 'Oak Board',
      itemType: 'Material',
      priceType: 'Purchase Price',
      price: 580,
      effectiveFrom: isoDateTime(-22, 10),
      effectiveTo: isoDateTime(-8, 10),
      isCurrent: false,
      reason: 'Earlier supplier rate',
      createdByUserId: 1,
      createdByName: 'Aylin Admin',
      createdAt: isoDateTime(-22, 10),
    },
    {
      id: 1704,
      companyId: 1,
      itemId: 204,
      itemName: 'Oak Board',
      itemType: 'Material',
      priceType: 'Purchase Price',
      price: 620,
      effectiveFrom: isoDateTime(-8, 10),
      effectiveTo: null,
      isCurrent: true,
      reason: 'Updated buying price',
      createdByUserId: 2,
      createdByName: 'Murat Manager',
      createdAt: isoDateTime(-8, 10),
    },
    ...items
      .filter((item) => ![201, 204].includes(item.id))
      .map((item, index) => ({
        id: 1705 + index,
        companyId: 1,
        itemId: item.id,
        itemName: item.name,
        itemType: item.itemType,
        priceType:
          item.itemType === 'Material'
            ? ('Purchase Price' as const)
            : ('Selling Price' as const),
        price: item.price,
        effectiveFrom: isoDateTime(-18, 9),
        effectiveTo: null,
        isCurrent: true,
        reason: 'Initial price',
        createdByUserId: 1,
        createdByName: 'Aylin Admin',
        createdAt: isoDateTime(-18, 9),
      })),
  ];

  priceHistories.forEach((history) => {
    history.currency =
      history.currency ?? productById.get(history.itemId)?.priceCurrency ?? 'TRY';
  });
  const suppliers: Supplier[] = [
    {
      id: 301,
      name: 'Anadolu Wood Supply',
      contactPerson: 'Burak Demir',
      email: 'orders@anadoluwood.example',
      phone: '+90 212 400 11 22',
      address: 'Istanbul Industrial Zone',
      notes: 'Reliable oak board supplier.',
      status: 'Active',
      createdByUserId: 1,
    },
    {
      id: 302,
      name: 'MetalPro Components',
      contactPerson: 'Cem Acar',
      email: 'sales@metalpro.example',
      phone: '+90 216 500 33 44',
      address: 'Gebze Organized Industrial Area',
      notes: 'Preferred for steel frame sets.',
      status: 'Active',
      createdByUserId: 2,
    },
    {
      id: 303,
      name: 'FurniParts Hardware',
      contactPerson: 'Nisa Eren',
      email: 'support@furniparts.example',
      phone: '+90 232 600 44 55',
      address: 'Izmir Furniture Market',
      notes: 'Drawer rails and assembly hardware.',
      status: 'Active',
      createdByUserId: 2,
    },
    {
      id: 304,
      name: 'PackRight Supplies',
      contactPerson: 'Okan Sari',
      email: 'hello@packright.example',
      phone: '+90 224 700 55 66',
      address: 'Bursa Packaging Center',
      notes: 'Packaging kits with short lead time.',
      status: 'Active',
      createdByUserId: 1,
    },
  ];

  const supplierMaterialLinks: SupplierMaterialLink[] = [
    {
      id: 401,
      supplierId: 301,
      materialItemId: 204,
      supplierItemCode: 'OAK-BOARD-A',
      supplierItemName: 'Oak board A grade',
      preferredSupplier: true,
      defaultUnitPrice: 620,
      minimumOrderQuantity: 10,
      leadTimeDays: 5,
      notes: 'Best quality for visible wood surfaces.',
      createdAt: isoDateTime(-18),
      updatedAt: isoDateTime(-8),
    },
    {
      id: 402,
      supplierId: 302,
      materialItemId: 205,
      supplierItemCode: 'ST-FRAME-STD',
      supplierItemName: 'Standard steel frame',
      preferredSupplier: true,
      defaultUnitPrice: 780,
      minimumOrderQuantity: 6,
      leadTimeDays: 7,
      notes: 'Use for desks and meeting tables.',
      createdAt: isoDateTime(-18),
      updatedAt: isoDateTime(-8),
    },
    {
      id: 403,
      supplierId: 303,
      materialItemId: 206,
      supplierItemCode: 'DR-RAIL-40',
      supplierItemName: 'Drawer rail set',
      preferredSupplier: true,
      defaultUnitPrice: 140,
      minimumOrderQuantity: 10,
      leadTimeDays: 4,
      notes: 'Partially received order is available for demo.',
      createdAt: isoDateTime(-15),
      updatedAt: isoDateTime(-5),
    },
    {
      id: 404,
      supplierId: 303,
      materialItemId: 209,
      supplierItemCode: 'SCR-MIX-BOX',
      supplierItemName: 'Mixed screw pack',
      preferredSupplier: true,
      defaultUnitPrice: 95,
      minimumOrderQuantity: 8,
      leadTimeDays: 3,
      notes: 'Common assembly stock.',
      createdAt: isoDateTime(-15),
      updatedAt: isoDateTime(-5),
    },
    {
      id: 405,
      supplierId: 304,
      materialItemId: 208,
      supplierItemCode: 'PKG-FURN-1',
      supplierItemName: 'Furniture packaging kit',
      preferredSupplier: true,
      defaultUnitPrice: 45,
      minimumOrderQuantity: 20,
      leadTimeDays: 2,
      notes: 'Fast restock.',
      createdAt: isoDateTime(-10),
      updatedAt: isoDateTime(-3),
    },
    {
      id: 406,
      supplierId: 301,
      materialItemId: 207,
      supplierItemCode: 'CLR-VARN-5L',
      supplierItemName: 'Clear varnish',
      preferredSupplier: true,
      defaultUnitPrice: 260,
      minimumOrderQuantity: 5,
      leadTimeDays: 5,
      notes: 'Used for finished wood surfaces.',
      createdAt: isoDateTime(-10),
      updatedAt: isoDateTime(-3),
    },
  ];

  supplierMaterialLinks.forEach((link) => {
    link.defaultUnitPriceCurrency =
      link.defaultUnitPriceCurrency ?? (link.supplierId === 301 ? 'USD' : 'TRY');
  });

  const exchangeRates: ExchangeRate[] = [
    {
      id: 2101,
      companyId: 1,
      fromCurrency: 'USD',
      toCurrency: 'TRY',
      rate: 32,
      effectiveDate: isoDate(-30),
      source: 'Manual',
      createdAt: isoDateTime(-30, 9),
      createdByUserId: 1,
    },
    {
      id: 2102,
      companyId: 1,
      fromCurrency: 'EUR',
      toCurrency: 'TRY',
      rate: 35,
      effectiveDate: isoDate(-30),
      source: 'Manual',
      createdAt: isoDateTime(-30, 9),
      createdByUserId: 1,
    },
    {
      id: 2103,
      companyId: 1,
      fromCurrency: 'GBP',
      toCurrency: 'TRY',
      rate: 41,
      effectiveDate: isoDate(-30),
      source: 'Manual',
      createdAt: isoDateTime(-30, 9),
      createdByUserId: 1,
    },
  ];

  const materialRequirements: MaterialRequirement[] = [
    { id: 501, productItemId: 201, materialItemId: 204, quantityPerUnit: 2.5 },
    { id: 502, productItemId: 201, materialItemId: 205, quantityPerUnit: 1 },
    { id: 503, productItemId: 201, materialItemId: 207, quantityPerUnit: 0.5 },
    { id: 504, productItemId: 201, materialItemId: 208, quantityPerUnit: 1 },
    { id: 505, productItemId: 201, materialItemId: 209, quantityPerUnit: 0.25 },
    { id: 506, productItemId: 202, materialItemId: 204, quantityPerUnit: 3 },
    { id: 507, productItemId: 202, materialItemId: 206, quantityPerUnit: 4 },
    { id: 508, productItemId: 202, materialItemId: 207, quantityPerUnit: 0.7 },
    { id: 509, productItemId: 202, materialItemId: 208, quantityPerUnit: 1 },
    { id: 510, productItemId: 202, materialItemId: 209, quantityPerUnit: 0.3 },
    { id: 511, productItemId: 202, materialItemId: 210, quantityPerUnit: 1 },
    { id: 512, productItemId: 203, materialItemId: 204, quantityPerUnit: 4 },
    { id: 513, productItemId: 203, materialItemId: 205, quantityPerUnit: 2 },
    { id: 514, productItemId: 203, materialItemId: 207, quantityPerUnit: 0.8 },
    { id: 515, productItemId: 203, materialItemId: 208, quantityPerUnit: 1 },
  ];

  const order401Items = [orderItem(productById.get(201)!, 2)];
  const order402Items = [
    orderItem(productById.get(202)!, 2),
    orderItem(productById.get(203)!, 1),
  ];
  const order403Items = [orderItem(productById.get(201)!, 1)];
  const order404Items = [orderItem(productById.get(203)!, 1)];
  const order405Items = [orderItem(productById.get(202)!, 1)];
  const order406Items = [orderItem(productById.get(203)!, 1)];

  const orders: Order[] = [
    {
      id: 601,
      orderNumber: 'HZN-ORD-0601',
      customerId: 101,
      customerName: 'Kaya Design Studio',
      orderDate: isoDate(-6),
      status: 'Pending',
      createdByUserId: 3,
      totalAmount: order401Items.reduce((sum, item) => sum + item.lineTotal, 0),
      items: order401Items,
    },
    {
      id: 602,
      orderNumber: 'HZN-ORD-0602',
      customerId: 102,
      customerName: 'Northwind Offices',
      orderDate: isoDate(-3),
      status: 'Pending',
      createdByUserId: 3,
      totalAmount: order402Items.reduce((sum, item) => sum + item.lineTotal, 0),
      items: order402Items,
    },
    {
      id: 603,
      orderNumber: 'HZN-ORD-0603',
      customerId: 103,
      customerName: 'Arslan Co-working',
      orderDate: isoDate(-14),
      status: 'Completed',
      createdByUserId: 1,
      totalAmount: order403Items.reduce((sum, item) => sum + item.lineTotal, 0),
      items: order403Items,
    },
    {
      id: 604,
      orderNumber: 'HZN-ORD-0604',
      customerId: 101,
      customerName: 'Kaya Design Studio',
      orderDate: isoDate(-1),
      status: 'Pending',
      createdByUserId: 3,
      totalAmount: order404Items.reduce((sum, item) => sum + item.lineTotal, 0),
      items: order404Items,
    },
    {
      id: 605,
      orderNumber: 'HZN-ORD-0605',
      customerId: 102,
      customerName: 'Northwind Offices',
      orderDate: isoDate(-10),
      status: 'Completed',
      createdByUserId: 3,
      totalAmount: order405Items.reduce((sum, item) => sum + item.lineTotal, 0),
      items: order405Items,
    },
    {
      id: 606,
      orderNumber: 'HZN-ORD-0606',
      customerId: 101,
      customerName: 'Kaya Design Studio',
      orderDate: isoDate(-9),
      status: 'Completed',
      createdByUserId: 3,
      totalAmount: order406Items.reduce((sum, item) => sum + item.lineTotal, 0),
      items: order406Items,
    },
  ];

  orders.forEach((order) => {
    const currency = order.currency ?? 'TRY';
    order.currency = currency;
    order.baseCurrency = order.baseCurrency ?? 'TRY';
    order.baseCurrencyAmount = order.baseCurrencyAmount ?? order.totalAmount;
    order.exchangeRateUsed = order.exchangeRateUsed ?? 1;
    order.exchangeRateMissing = order.exchangeRateMissing ?? false;
    order.items = order.items.map((item) => ({
      ...item,
      currency: item.currency ?? currency,
      baseCurrencyAmount: item.baseCurrencyAmount ?? item.lineTotal,
      exchangeRateUsed: item.exchangeRateUsed ?? 1,
    }));
  });

  const shipments: Shipment[] = [
    {
      id: 2201,
      shipmentNumber: 'SHP-2201',
      orderId: 603,
      orderNumber: 'HZN-ORD-0603',
      customerId: 103,
      customerName: 'Arslan Co-working',
      status: 'Ready to Ship',
      deliveryAddress: 'Arslan Co-working delivery desk',
      contactName: 'Arslan Co-working',
      contactPhone: '+90 555 000 0103',
      carrierName: 'Horizon Delivery',
      driverName: 'Demo Driver',
      trackingNumber: 'TRK-2201',
      plannedShipDate: isoDate(1),
      shippedAt: null,
      deliveredAt: null,
      deliveryNote: 'Ready for dispatch.',
      proofAttachmentIds: [],
      createdByUserId: 3,
      createdByName: 'Sales User',
      createdAt: isoDateTime(-1),
      updatedAt: isoDateTime(-1),
    },
    {
      id: 2202,
      shipmentNumber: 'SHP-2202',
      orderId: 605,
      orderNumber: 'HZN-ORD-0605',
      customerId: 102,
      customerName: 'Northwind Offices',
      status: 'Shipped',
      deliveryAddress: 'Northwind Offices receiving area',
      contactName: 'Northwind Offices',
      contactPhone: '+90 555 000 0102',
      carrierName: 'Local Carrier',
      driverName: 'Murat Demo',
      trackingNumber: 'TRK-2202',
      plannedShipDate: isoDate(0),
      shippedAt: isoDateTime(-1),
      deliveredAt: null,
      deliveryNote: 'Left warehouse yesterday.',
      proofAttachmentIds: [],
      createdByUserId: 3,
      createdByName: 'Sales User',
      createdAt: isoDateTime(-2),
      updatedAt: isoDateTime(-1),
    },
    {
      id: 2203,
      shipmentNumber: 'SHP-2203',
      orderId: 606,
      orderNumber: 'HZN-ORD-0606',
      customerId: 101,
      customerName: 'Kaya Design Studio',
      status: 'Delivered',
      deliveryAddress: 'Kaya Design Studio front desk',
      contactName: 'Kaya Design Studio',
      contactPhone: '+90 555 000 0101',
      carrierName: 'Horizon Delivery',
      driverName: 'Ayse Demo',
      trackingNumber: 'TRK-2203',
      plannedShipDate: isoDate(-2),
      shippedAt: isoDateTime(-2),
      deliveredAt: isoDateTime(-1),
      deliveryNote: 'Delivered and signed at reception.',
      proofAttachmentIds: [],
      createdByUserId: 3,
      createdByName: 'Sales User',
      createdAt: isoDateTime(-3),
      updatedAt: isoDateTime(-1),
    },
  ];

  const quotationLine = (product: Product, quantity: number) => ({
    itemId: product.id,
    itemName: product.name,
    itemType: 'Product',
    sku: product.sku,
    unit: product.unit,
    quantity,
    unitPrice: product.price,
    lineTotal: quantity * product.price,
    currency: 'TRY',
    originalUnitPrice: null,
    originalCurrency: null,
    priceSource: 'Item price',
  });
  const quotation501Lines = [quotationLine(productById.get(201)!, 1)];
  const quotation502Lines = [quotationLine(productById.get(202)!, 1)];
  const quotation503Lines = [quotationLine(productById.get(203)!, 1)];
  const quotation504Lines = [quotationLine(productById.get(201)!, 2)];
  const quotation505Lines = [quotationLine(productById.get(202)!, 2)];
  const quotations: Quotation[] = [
    {
      id: 501,
      companyId: 1,
      quotationNumber: 'QT-0501',
      customerId: 101,
      customerName: 'Kaya Design Studio',
      status: 'Draft',
      quotationDate: isoDate(-1),
      validUntil: isoDate(14),
      currency: 'TRY',
      subtotal: quotation501Lines.reduce((sum, item) => sum + item.lineTotal, 0),
      discountAmount: 0,
      totalAmount: quotation501Lines.reduce((sum, item) => sum + item.lineTotal, 0),
      baseCurrency: 'TRY',
      baseCurrencyTotal: quotation501Lines.reduce((sum, item) => sum + item.lineTotal, 0),
      exchangeRateUsed: 1,
      missingExchangeRate: false,
      missingExchangeRateMessage: null,
      notes: 'Initial estimate for office refresh.',
      terms: 'Valid for 14 days.',
      createdByUserId: 3,
      createdByName: 'Selin Sales',
      createdAt: isoDateTime(-1, 9),
      updatedAt: isoDateTime(-1, 9),
      lineItems: quotation501Lines,
    },
    {
      id: 502,
      companyId: 1,
      quotationNumber: 'QT-0502',
      customerId: 102,
      customerName: 'Northwind Offices',
      status: 'Sent',
      quotationDate: isoDate(-3),
      validUntil: isoDate(10),
      currency: 'TRY',
      subtotal: quotation502Lines.reduce((sum, item) => sum + item.lineTotal, 0),
      discountAmount: 0,
      totalAmount: quotation502Lines.reduce((sum, item) => sum + item.lineTotal, 0),
      baseCurrency: 'TRY',
      baseCurrencyTotal: quotation502Lines.reduce((sum, item) => sum + item.lineTotal, 0),
      exchangeRateUsed: 1,
      missingExchangeRate: false,
      missingExchangeRateMessage: null,
      notes: 'Sent for purchasing review.',
      terms: 'Delivery timeline depends on stock availability.',
      createdByUserId: 3,
      createdByName: 'Selin Sales',
      createdAt: isoDateTime(-3, 11),
      updatedAt: isoDateTime(-2, 9),
      sentAt: isoDateTime(-2, 9),
      lineItems: quotation502Lines,
    },
    {
      id: 503,
      companyId: 1,
      quotationNumber: 'QT-0503',
      customerId: 103,
      customerName: 'Arslan Co-working',
      status: 'Accepted',
      quotationDate: isoDate(-5),
      validUntil: isoDate(8),
      currency: 'TRY',
      subtotal: quotation503Lines.reduce((sum, item) => sum + item.lineTotal, 0),
      discountAmount: 0,
      totalAmount: quotation503Lines.reduce((sum, item) => sum + item.lineTotal, 0),
      baseCurrency: 'TRY',
      baseCurrencyTotal: quotation503Lines.reduce((sum, item) => sum + item.lineTotal, 0),
      exchangeRateUsed: 1,
      missingExchangeRate: false,
      missingExchangeRateMessage: null,
      notes: 'Customer approved by phone.',
      terms: 'Convert to order when ready.',
      createdByUserId: 3,
      createdByName: 'Selin Sales',
      createdAt: isoDateTime(-5, 10),
      updatedAt: isoDateTime(-4, 14),
      sentAt: isoDateTime(-5, 15),
      acceptedAt: isoDateTime(-4, 14),
      lineItems: quotation503Lines,
    },
    {
      id: 504,
      companyId: 1,
      quotationNumber: 'QT-0504',
      customerId: 101,
      customerName: 'Kaya Design Studio',
      status: 'Rejected',
      quotationDate: isoDate(-7),
      validUntil: isoDate(2),
      currency: 'TRY',
      subtotal: quotation504Lines.reduce((sum, item) => sum + item.lineTotal, 0),
      discountAmount: 0,
      totalAmount: quotation504Lines.reduce((sum, item) => sum + item.lineTotal, 0),
      baseCurrency: 'TRY',
      baseCurrencyTotal: quotation504Lines.reduce((sum, item) => sum + item.lineTotal, 0),
      exchangeRateUsed: 1,
      missingExchangeRate: false,
      missingExchangeRateMessage: null,
      notes: 'Customer requested a smaller scope.',
      terms: '',
      createdByUserId: 3,
      createdByName: 'Selin Sales',
      createdAt: isoDateTime(-7, 10),
      updatedAt: isoDateTime(-6, 16),
      sentAt: isoDateTime(-7, 14),
      rejectedAt: isoDateTime(-6, 16),
      rejectionReason: 'Budget changed.',
      lineItems: quotation504Lines,
    },
    {
      id: 505,
      companyId: 1,
      quotationNumber: 'QT-0505',
      customerId: 101,
      customerName: 'Kaya Design Studio',
      status: 'Converted',
      quotationDate: isoDate(-8),
      validUntil: isoDate(5),
      currency: 'TRY',
      subtotal: quotation505Lines.reduce((sum, item) => sum + item.lineTotal, 0),
      discountAmount: 0,
      totalAmount: quotation505Lines.reduce((sum, item) => sum + item.lineTotal, 0),
      baseCurrency: 'TRY',
      baseCurrencyTotal: quotation505Lines.reduce((sum, item) => sum + item.lineTotal, 0),
      exchangeRateUsed: 1,
      missingExchangeRate: false,
      missingExchangeRateMessage: null,
      notes: 'Converted into an active order.',
      terms: '',
      createdByUserId: 3,
      createdByName: 'Selin Sales',
      createdAt: isoDateTime(-8, 9),
      updatedAt: isoDateTime(-6, 9),
      sentAt: isoDateTime(-8, 11),
      acceptedAt: isoDateTime(-7, 13),
      convertedOrderId: 601,
      convertedOrderNumber: 'HZN-ORD-0601',
      lineItems: quotation505Lines,
    },
  ];

  const convertedDemoOrder = orders.find((order) => order.id === 601);
  if (convertedDemoOrder) {
    convertedDemoOrder.linkedQuotationId = 505;
    convertedDemoOrder.linkedQuotationNumber = 'QT-0505';
  }

  const returns: CustomerReturn[] = [
    {
      id: 1601,
      returnNumber: 'RET-1601',
      orderId: 605,
      orderNumber: 'HZN-ORD-0605',
      customerId: 102,
      customerName: 'Northwind Offices',
      status: 'Requested',
      reason: 'Customer reported the wrong cabinet color.',
      notes: 'Waiting for manager review.',
      createdByUserId: 3,
      createdByName: 'Selin Sales',
      createdAt: isoDateTime(-1, 11),
      updatedAt: isoDateTime(-1, 11),
      receivedAt: null,
      completedAt: null,
      refundStatus: 'Pending',
      refundAmount: 3500,
      stockRestored: false,
      lineItems: [
        {
          itemId: 202,
          itemName: 'Storage Cabinet',
          sku: 'PRD-CAB-002',
          unit: 'pcs',
          orderedQuantity: 1,
          returnQuantity: 1,
          reason: 'Wrong color',
          restock: true,
          refundAmount: 3500,
        },
      ],
    },
    {
      id: 1602,
      returnNumber: 'RET-1602',
      orderId: 606,
      orderNumber: 'HZN-ORD-0606',
      customerId: 101,
      customerName: 'Kaya Design Studio',
      status: 'Approved',
      reason: 'Customer found minor surface damage.',
      notes: 'Approved for return, waiting to receive.',
      createdByUserId: 3,
      createdByName: 'Selin Sales',
      createdAt: isoDateTime(-2, 10),
      updatedAt: isoDateTime(-1, 14),
      receivedAt: null,
      completedAt: null,
      refundStatus: 'Partially Refunded',
      refundAmount: 2200,
      stockRestored: false,
      lineItems: [
        {
          itemId: 203,
          itemName: 'Conference Table',
          sku: 'PRD-TABLE-003',
          unit: 'pcs',
          orderedQuantity: 1,
          returnQuantity: 1,
          reason: 'Minor damage',
          restock: false,
          refundAmount: 2200,
        },
      ],
    },
    {
      id: 1603,
      returnNumber: 'RET-1603',
      orderId: 603,
      orderNumber: 'HZN-ORD-0603',
      customerId: 103,
      customerName: 'Arslan Co-working',
      status: 'Completed',
      reason: 'Customer returned one desk after duplicate order.',
      notes: 'Returned item was inspected and restocked.',
      createdByUserId: 1,
      createdByName: 'Aylin Admin',
      createdAt: isoDateTime(-3, 11),
      updatedAt: isoDateTime(-2, 16),
      receivedAt: isoDateTime(-2, 15),
      completedAt: isoDateTime(-2, 16),
      refundStatus: 'Refunded',
      refundAmount: 4200,
      stockRestored: true,
      lineItems: [
        {
          itemId: 201,
          itemName: 'Modular Desk',
          sku: 'PRD-DESK-001',
          unit: 'pcs',
          orderedQuantity: 1,
          returnQuantity: 1,
          reason: 'Duplicate order',
          restock: true,
          refundAmount: 4200,
        },
      ],
    },
  ];

  returns.forEach((customerReturn) => {
    const relatedOrder = orders.find((order) => order.id === customerReturn.orderId);
    const currency =
      customerReturn.refundCurrency ?? relatedOrder?.currency ?? 'TRY';
    customerReturn.refundCurrency = currency;
    customerReturn.baseRefundAmount =
      customerReturn.baseRefundAmount ?? customerReturn.refundAmount;
    customerReturn.exchangeRateUsed = customerReturn.exchangeRateUsed ?? 1;
  });

  const productionJobs: ProductionJob[] = [
    {
      id: 701,
      jobNumber: 'HZN-PRD-0701',
      orderId: 601,
      orderNumber: 'HZN-ORD-0601',
      customerName: 'Kaya Design Studio',
      status: 'In Progress',
      startDate: isoDate(-4),
      dueDate: isoDate(3),
      notes: 'Ready after final assembly and quality check.',
      materialSourceLocationId: 1802,
      materialSourceLocationName: 'Production Area',
      outputLocationId: 1801,
      outputLocationName: 'Main Warehouse',
      outputLines: [
        {
          itemId: 201,
          itemName: 'Modular Desk',
          sku: 'PRD-DESK-001',
          unit: 'pcs',
          quantity: 2,
          outputLocationId: 1801,
          outputLocationName: 'Main Warehouse',
        },
      ],
      createdByUserId: 2,
    },
    {
      id: 702,
      jobNumber: 'HZN-PRD-0702',
      orderId: 602,
      orderNumber: 'HZN-ORD-0602',
      customerName: 'Northwind Offices',
      status: 'Pending',
      startDate: isoDate(-1),
      dueDate: isoDate(5),
      notes: 'Waiting for drawer rails and edge banding.',
      materialSourceLocationId: 1802,
      materialSourceLocationName: 'Production Area',
      outputLocationId: 1801,
      outputLocationName: 'Main Warehouse',
      outputLines: [
        {
          itemId: 202,
          itemName: 'Storage Cabinet',
          sku: 'PRD-CAB-002',
          unit: 'pcs',
          quantity: 2,
          outputLocationId: 1801,
          outputLocationName: 'Main Warehouse',
        },
      ],
      createdByUserId: 2,
    },
    {
      id: 703,
      jobNumber: 'HZN-PRD-0703',
      orderId: 603,
      orderNumber: 'HZN-ORD-0603',
      customerName: 'Arslan Co-working',
      status: 'Completed',
      startDate: isoDate(-12),
      dueDate: isoDate(-4),
      notes: 'Completed demo job with stock history.',
      materialSourceLocationId: 1801,
      materialSourceLocationName: 'Main Warehouse',
      outputLocationId: 1801,
      outputLocationName: 'Main Warehouse',
      outputLines: [
        {
          itemId: 201,
          itemName: 'Modular Desk',
          sku: 'PRD-DESK-001',
          unit: 'pcs',
          quantity: 1,
          outputLocationId: 1801,
          outputLocationName: 'Main Warehouse',
        },
      ],
      completionNote: 'Completed with demo finish check.',
      completionProofName: 'finish-check-photo.jpg',
      completedAt: isoDateTime(-4, 16),
      createdByUserId: 1,
    },
    {
      id: 704,
      jobNumber: 'HZN-PRD-0704',
      orderId: null,
      orderNumber: '',
      customerName: '',
      status: 'Pending',
      startDate: isoDate(0),
      dueDate: isoDate(6),
      notes:
        'Internal stock production demo. Add produced items before completion.',
      materialSourceLocationId: 1802,
      materialSourceLocationName: 'Production Area',
      outputLocationId: 1801,
      outputLocationName: 'Main Warehouse',
      outputLines: [],
      createdByUserId: 2,
    },
  ];

  const tasks: Task[] = [
    {
      id: 801,
      title: 'Cut desk panels',
      description: 'Prepare oak board panels for the modular desk order.',
      assignedUserId: 4,
      assignedByUserId: 2,
      dueDate: isoDate(-1),
      status: 'Completed',
      priority: 'High',
      orderId: 601,
      productionJobId: 701,
    },
    {
      id: 802,
      title: 'Assemble desk frames',
      description: 'Assemble frames and attach the desk panels.',
      assignedUserId: 4,
      assignedByUserId: 2,
      dueDate: isoDate(1),
      status: 'In Progress',
      priority: 'High',
      orderId: 601,
      productionJobId: 701,
    },
    {
      id: 803,
      title: 'Final desk quality check',
      description: 'Check stability, finish, and packaging readiness.',
      assignedUserId: 5,
      assignedByUserId: 2,
      dueDate: isoDate(2),
      status: 'Not Started',
      priority: 'Medium',
      orderId: 601,
      productionJobId: 701,
    },
    {
      id: 804,
      title: 'Confirm drawer rail delivery',
      description:
        'Follow up with the supplier before cabinet production starts.',
      assignedUserId: 2,
      assignedByUserId: 1,
      dueDate: isoDate(0),
      status: 'In Progress',
      priority: 'High',
      orderId: 602,
      productionJobId: 702,
    },
    {
      id: 805,
      title: 'Confirm delivery date with customer',
      description:
        'Call the customer and confirm the delivery date for the meeting table.',
      assignedUserId: 3,
      assignedByUserId: 2,
      dueDate: isoDate(-2),
      status: 'Not Started',
      priority: 'High',
      orderId: 604,
      productionJobId: null,
    },
    {
      id: 806,
      title: 'Close delivery paperwork',
      description: 'Prepare final paperwork for the completed desk order.',
      assignedUserId: 3,
      assignedByUserId: 1,
      dueDate: isoDate(-5),
      status: 'Completed',
      priority: 'Medium',
      orderId: 603,
      productionJobId: 703,
    },
    {
      id: 807,
      title: 'Prepare showroom samples',
      description:
        'Arrange finished sample products before the next customer visit.',
      assignedUserId: 5,
      assignedByUserId: 2,
      dueDate: isoDate(4),
      status: 'Not Started',
      priority: 'Low',
      orderId: null,
      productionJobId: null,
    },
  ];

  const purchaseOrders: PurchaseOrder[] = [
    {
      id: 904,
      purchaseOrderNumber: 'HZN-PO-0904',
      supplierId: 304,
      supplierName: 'PackRight Supplies',
      status: 'Draft',
      orderDate: isoDate(0),
      expectedDate: isoDate(3),
      notes: 'Draft packaging restock for approval demo.',
      createdByUserId: 2,
      totalAmount: 30 * 45,
      lineItems: [purchaseLine(productById.get(208)!, 30, 0, 45)],
      receivedAt: null,
    },
    {
      id: 905,
      purchaseOrderNumber: 'HZN-PO-0905',
      supplierId: 301,
      supplierName: 'Anadolu Wood Supply',
      status: 'Pending Approval',
      orderDate: isoDate(-1),
      expectedDate: isoDate(5),
      notes: 'Waiting for approval before ordering oak board.',
      createdByUserId: 2,
      totalAmount: 12 * 620,
      lineItems: [purchaseLine(productById.get(204)!, 12, 0, 620)],
      receivedAt: null,
      submittedAt: isoDateTime(-1, 11),
      submittedByUserId: 2,
      submittedByName: 'Murat Manager',
      approvalHistory: [
        {
          action: 'Submitted',
          userId: 2,
          userName: 'Murat Manager',
          note: '',
          createdAt: isoDateTime(-1, 11),
        },
      ],
    },
    {
      id: 906,
      purchaseOrderNumber: 'HZN-PO-0906',
      supplierId: 303,
      supplierName: 'FurniParts Hardware',
      status: 'Approved',
      orderDate: isoDate(-3),
      expectedDate: isoDate(4),
      notes: 'Approved screw pack purchase, ready to mark as ordered.',
      createdByUserId: 2,
      totalAmount: 8 * 95,
      lineItems: [purchaseLine(productById.get(209)!, 8, 0, 95)],
      receivedAt: null,
      submittedAt: isoDateTime(-3, 10),
      submittedByUserId: 2,
      submittedByName: 'Murat Manager',
      approvedAt: isoDateTime(-2, 15),
      approvedByUserId: 1,
      approvedByName: 'Aylin Admin',
      approvalNote: 'Approved for low-stock refill.',
      approvalHistory: [
        {
          action: 'Submitted',
          userId: 2,
          userName: 'Murat Manager',
          note: '',
          createdAt: isoDateTime(-3, 10),
        },
        {
          action: 'Approved',
          userId: 1,
          userName: 'Aylin Admin',
          note: 'Approved for low-stock refill.',
          createdAt: isoDateTime(-2, 15),
        },
      ],
    },
    {
      id: 907,
      purchaseOrderNumber: 'HZN-PO-0907',
      supplierId: 301,
      supplierName: 'Anadolu Wood Supply',
      status: 'Rejected',
      orderDate: isoDate(-4),
      expectedDate: isoDate(6),
      notes: 'Rejected approval example for revision.',
      createdByUserId: 2,
      totalAmount: 5 * 260,
      lineItems: [purchaseLine(productById.get(207)!, 5, 0, 260)],
      receivedAt: null,
      submittedAt: isoDateTime(-4, 10),
      submittedByUserId: 2,
      submittedByName: 'Murat Manager',
      rejectedAt: isoDateTime(-3, 16),
      rejectedByUserId: 1,
      rejectedByName: 'Aylin Admin',
      rejectionReason: 'Please confirm the supplier delivery date first.',
      approvalHistory: [
        {
          action: 'Submitted',
          userId: 2,
          userName: 'Murat Manager',
          note: '',
          createdAt: isoDateTime(-4, 10),
        },
        {
          action: 'Rejected',
          userId: 1,
          userName: 'Aylin Admin',
          note: 'Please confirm the supplier delivery date first.',
          createdAt: isoDateTime(-3, 16),
        },
      ],
    },
    {
      id: 901,
      purchaseOrderNumber: 'HZN-PO-0901',
      supplierId: 302,
      supplierName: 'MetalPro Components',
      status: 'Ordered',
      orderDate: isoDate(-2),
      expectedDate: isoDate(4),
      notes: 'Covers low steel frame and screw pack stock.',
      createdByUserId: 2,
      totalAmount: 12 * 780 + 8 * 95,
      lineItems: [
        purchaseLine(productById.get(205)!, 12, 0, 780),
        purchaseLine(productById.get(209)!, 8, 0, 95),
      ],
      receivedAt: null,
    },
    {
      id: 902,
      purchaseOrderNumber: 'HZN-PO-0902',
      supplierId: 303,
      supplierName: 'FurniParts Hardware',
      status: 'Partially Received',
      orderDate: isoDate(-6),
      expectedDate: isoDate(2),
      notes: 'Use this order to demonstrate partial receiving.',
      createdByUserId: 2,
      totalAmount: 10 * 140,
      lineItems: [purchaseLine(productById.get(206)!, 10, 4, 140)],
      receivedAt: null,
    },
    {
      id: 903,
      purchaseOrderNumber: 'HZN-PO-0903',
      supplierId: 301,
      supplierName: 'Anadolu Wood Supply',
      status: 'Received',
      orderDate: isoDate(-14),
      expectedDate: isoDate(-9),
      notes: 'Fully received oak board order for stock history demo.',
      createdByUserId: 1,
      totalAmount: 20 * 620,
      lineItems: [purchaseLine(productById.get(204)!, 20, 20, 620)],
      receivedAt: isoDateTime(-8, 14),
    },
  ];

  purchaseOrders.forEach((purchaseOrder) => {
    const currency = purchaseOrder.currency ?? 'TRY';
    purchaseOrder.currency = currency;
    purchaseOrder.baseCurrency = purchaseOrder.baseCurrency ?? 'TRY';
    purchaseOrder.baseCurrencyAmount =
      purchaseOrder.baseCurrencyAmount ?? purchaseOrder.totalAmount;
    purchaseOrder.exchangeRateUsed = purchaseOrder.exchangeRateUsed ?? 1;
    purchaseOrder.exchangeRateMissing = purchaseOrder.exchangeRateMissing ?? false;
    purchaseOrder.approvalHistory = purchaseOrder.approvalHistory ?? [];
    purchaseOrder.lineItems = purchaseOrder.lineItems.map((item) => ({
      ...item,
      currency: item.currency ?? currency,
      baseCurrencyAmount: item.baseCurrencyAmount ?? item.lineTotal,
      exchangeRateUsed: item.exchangeRateUsed ?? 1,
    }));
  });

  const financialRecords: FinancialRecord[] = [
    {
      id: 2301,
      companyId: 1,
      recordNumber: 'FIN-2301',
      type: 'Income',
      category: 'Order income',
      direction: 'Money In',
      amount: orders.find((order) => order.id === 603)?.totalAmount ?? 0,
      currency: 'TRY',
      baseCurrencyAmount: orders.find((order) => order.id === 603)?.totalAmount ?? 0,
      baseCurrency: 'TRY',
      exchangeRateUsed: 1,
      exchangeRateDate: isoDate(-14),
      missingExchangeRateMessage: null,
      recordDate: isoDate(-14),
      title: 'Income from HZN-ORD-0603',
      description: 'Demo income record linked to a completed order.',
      paymentMethod: 'Bank transfer',
      status: 'Confirmed',
      sourceType: 'Order',
      sourceId: 603,
      sourceNumber: 'HZN-ORD-0603',
      customerId: 103,
      customerName: 'Arslan Co-working',
      supplierId: null,
      supplierName: null,
      createdByUserId: 1,
      createdByName: 'Aylin Admin',
      createdAt: isoDateTime(-14, 12),
      updatedAt: isoDateTime(-14, 12),
    },
    {
      id: 2302,
      companyId: 1,
      recordNumber: 'FIN-2302',
      type: 'Purchase',
      category: 'Purchase order',
      direction: 'Money Out',
      amount: purchaseOrders.find((order) => order.id === 901)?.totalAmount ?? 0,
      currency: 'TRY',
      baseCurrencyAmount: purchaseOrders.find((order) => order.id === 901)?.totalAmount ?? 0,
      baseCurrency: 'TRY',
      exchangeRateUsed: 1,
      exchangeRateDate: isoDate(-2),
      missingExchangeRateMessage: null,
      recordDate: isoDate(-2),
      title: 'Purchase HZN-PO-0901',
      description: 'Demo purchase record linked to an ordered purchase order.',
      paymentMethod: 'Bank transfer',
      status: 'Confirmed',
      sourceType: 'Purchase Order',
      sourceId: 901,
      sourceNumber: 'HZN-PO-0901',
      customerId: null,
      customerName: null,
      supplierId: 302,
      supplierName: 'MetalPro Components',
      createdByUserId: 2,
      createdByName: 'Murat Manager',
      createdAt: isoDateTime(-2, 12),
      updatedAt: isoDateTime(-2, 12),
    },
    {
      id: 2303,
      companyId: 1,
      recordNumber: 'FIN-2303',
      type: 'Refund',
      category: 'Customer refund',
      direction: 'Money Out',
      amount: returns.find((customerReturn) => customerReturn.id === 1603)?.refundAmount ?? 0,
      currency: 'TRY',
      baseCurrencyAmount: returns.find((customerReturn) => customerReturn.id === 1603)?.refundAmount ?? 0,
      baseCurrency: 'TRY',
      exchangeRateUsed: 1,
      exchangeRateDate: isoDate(-2),
      missingExchangeRateMessage: null,
      recordDate: isoDate(-2),
      title: 'Refund for RET-1603',
      description: 'Demo refund record linked to a completed return.',
      paymentMethod: 'Card refund',
      status: 'Confirmed',
      sourceType: 'Return',
      sourceId: 1603,
      sourceNumber: 'RET-1603',
      customerId: 103,
      customerName: 'Arslan Co-working',
      supplierId: null,
      supplierName: null,
      createdByUserId: 1,
      createdByName: 'Aylin Admin',
      createdAt: isoDateTime(-2, 16),
      updatedAt: isoDateTime(-2, 16),
    },
    {
      id: 2304,
      companyId: 1,
      recordNumber: 'FIN-2304',
      type: 'Expense',
      category: 'Office supplies',
      direction: 'Money Out',
      amount: 120,
      currency: 'USD',
      baseCurrencyAmount: 3900,
      baseCurrency: 'TRY',
      exchangeRateUsed: 32.5,
      exchangeRateDate: isoDate(-1),
      missingExchangeRateMessage: null,
      recordDate: isoDate(-1),
      title: 'Manual office supplies expense',
      description: 'Demo manual expense in foreign currency.',
      paymentMethod: 'Company card',
      status: 'Confirmed',
      sourceType: 'Manual',
      sourceId: null,
      sourceNumber: null,
      customerId: null,
      customerName: null,
      supplierId: null,
      supplierName: null,
      createdByUserId: 2,
      createdByName: 'Murat Manager',
      createdAt: isoDateTime(-1, 10),
      updatedAt: isoDateTime(-1, 10),
    },
    {
      id: 2305,
      companyId: 1,
      recordNumber: 'FIN-2305',
      type: 'Income',
      category: 'Order payment',
      direction: 'Money In',
      amount: Math.round(((orders.find((order) => order.id === 605)?.totalAmount ?? 0) / 2) * 100) / 100,
      currency: 'TRY',
      baseCurrencyAmount: Math.round(((orders.find((order) => order.id === 605)?.totalAmount ?? 0) / 2) * 100) / 100,
      baseCurrency: 'TRY',
      exchangeRateUsed: 1,
      exchangeRateDate: isoDate(-9),
      missingExchangeRateMessage: null,
      recordDate: isoDate(-9),
      title: 'Payment for HZN-ORD-0605',
      description: 'Demo partial customer payment.',
      paymentMethod: 'Bank transfer',
      status: 'Confirmed',
      sourceType: 'Order',
      sourceId: 605,
      sourceNumber: 'HZN-ORD-0605',
      customerId: 102,
      customerName: 'Northwind Offices',
      supplierId: null,
      supplierName: null,
      createdByUserId: 2,
      createdByName: 'Murat Manager',
      createdAt: isoDateTime(-9, 14),
      updatedAt: isoDateTime(-9, 14),
    },
    {
      id: 2306,
      companyId: 1,
      recordNumber: 'FIN-2306',
      type: 'Income',
      category: 'Order payment',
      direction: 'Money In',
      amount: orders.find((order) => order.id === 606)?.totalAmount ?? 0,
      currency: 'TRY',
      baseCurrencyAmount: orders.find((order) => order.id === 606)?.totalAmount ?? 0,
      baseCurrency: 'TRY',
      exchangeRateUsed: 1,
      exchangeRateDate: isoDate(-8),
      missingExchangeRateMessage: null,
      recordDate: isoDate(-8),
      title: 'Payment for HZN-ORD-0606',
      description: 'Demo full customer payment.',
      paymentMethod: 'Card',
      status: 'Confirmed',
      sourceType: 'Order',
      sourceId: 606,
      sourceNumber: 'HZN-ORD-0606',
      customerId: 101,
      customerName: 'Kaya Design Studio',
      supplierId: null,
      supplierName: null,
      createdByUserId: 1,
      createdByName: 'Aylin Admin',
      createdAt: isoDateTime(-8, 15),
      updatedAt: isoDateTime(-8, 15),
    },
    {
      id: 2307,
      companyId: 1,
      recordNumber: 'FIN-2307',
      type: 'Income',
      category: 'Order payment',
      direction: 'Money In',
      amount: 500,
      currency: 'TRY',
      baseCurrencyAmount: 500,
      baseCurrency: 'TRY',
      exchangeRateUsed: 1,
      exchangeRateDate: isoDate(-8),
      missingExchangeRateMessage: null,
      recordDate: isoDate(-8),
      title: 'Payment for HZN-ORD-0605',
      description: 'Cancelled demo payment retained for audit history.',
      paymentMethod: 'Cash',
      status: 'Cancelled',
      sourceType: 'Order',
      sourceId: 605,
      sourceNumber: 'HZN-ORD-0605',
      customerId: 102,
      customerName: 'Northwind Offices',
      supplierId: null,
      supplierName: null,
      createdByUserId: 2,
      createdByName: 'Murat Manager',
      createdAt: isoDateTime(-8, 16),
      updatedAt: isoDateTime(-8, 17),
    },
  ];

  const requests: AppRequest[] = [
    {
      id: 1001,
      type: 'TaskReopen',
      status: 'Pending',
      requesterUserId: 4,
      targetUserId: 2,
      title: 'Reopen task: Close delivery paperwork',
      message: 'The customer asked for one correction before final filing.',
      relatedEntityType: 'task',
      relatedEntityId: 806,
      relatedOrderId: 603,
      relatedProductionJobId: 703,
      relatedTaskId: 806,
      relatedTaskTitle: 'Close delivery paperwork',
      relatedOrderNumber: 'HZN-ORD-0603',
      relatedProductionJobNumber: 'HZN-PRD-0703',
      createdAt: isoDateTime(-1, 9),
      resolvedAt: null,
      resolvedByUserId: null,
      resolutionNote: null,
    },
    {
      id: 1002,
      type: 'ProductionJobReopen',
      status: 'Approved',
      requesterUserId: 2,
      targetUserId: 1,
      title: 'Approved reopen request for completed production',
      message: 'A finish issue was found during final review.',
      relatedEntityType: 'productionJob',
      relatedEntityId: 703,
      relatedOrderId: 603,
      relatedProductionJobId: 703,
      relatedTaskId: null,
      relatedTaskTitle: null,
      relatedOrderNumber: 'HZN-ORD-0603',
      relatedProductionJobNumber: 'HZN-PRD-0703',
      createdAt: isoDateTime(-7, 11),
      resolvedAt: isoDateTime(-6, 15),
      resolvedByUserId: 1,
      resolutionNote:
        'Approved for demo: production can be reopened when review is needed.',
    },
    {
      id: 1003,
      type: 'OrderReopen',
      status: 'Rejected',
      requesterUserId: 3,
      targetUserId: 1,
      title: 'Rejected reopen request for completed order',
      message: 'The requested change should be handled as a new order.',
      relatedEntityType: 'order',
      relatedEntityId: 603,
      relatedOrderId: 603,
      relatedProductionJobId: 703,
      relatedTaskId: null,
      relatedTaskTitle: null,
      relatedOrderNumber: 'HZN-ORD-0603',
      relatedProductionJobNumber: 'HZN-PRD-0703',
      createdAt: isoDateTime(-5, 10),
      resolvedAt: isoDateTime(-5, 16),
      resolvedByUserId: 1,
      resolutionNote: 'Rejected because the order is already delivered.',
    },
  ];

  const notifications: Notification[] = [
    {
      id: 1101,
      recipientUserId: 2,
      title: 'Request waiting for review',
      message: 'Emre Worker asked to reopen a completed task.',
      type: 'RequestCreated',
      relatedEntityType: 'request',
      relatedEntityId: 1001,
      isRead: false,
      createdAt: isoDateTime(-1, 9),
      actorUserId: 4,
    },
    {
      id: 1102,
      recipientUserId: 4,
      title: 'Task due soon',
      message: 'Assemble desk frames is due soon.',
      type: 'TaskDueSoon',
      relatedEntityType: 'task',
      relatedEntityId: 802,
      isRead: false,
      createdAt: isoDateTime(0, 8),
      actorUserId: 2,
    },
    {
      id: 1103,
      recipientUserId: 3,
      title: 'Order needs follow-up',
      message: 'Confirm delivery date with the customer for HZN-ORD-0604.',
      type: 'TaskAssigned',
      relatedEntityType: 'task',
      relatedEntityId: 805,
      isRead: false,
      createdAt: isoDateTime(-2, 10),
      actorUserId: 2,
    },
    {
      id: 1104,
      recipientUserId: 1,
      title: 'Low stock needs attention',
      message: 'Several materials are low or out of stock.',
      type: 'InventoryAlert',
      relatedEntityType: 'item',
      relatedEntityId: 210,
      isRead: true,
      createdAt: isoDateTime(-3, 13),
      actorUserId: 2,
    },
  ];

  const inventoryMovements: InventoryMovement[] = [
    {
      id: 1201,
      itemId: 204,
      itemName: 'Oak Board',
      itemType: 'Material',
      itemUnit: 'm',
      movementType: 'Purchase Received',
      quantityChange: 20,
      stockBefore: 8,
      stockAfter: 28,
      reason: 'Purchase received',
      message: 'Oak Board was received from HZN-PO-0903.',
      relatedEntityType: 'purchaseOrder',
      relatedEntityId: 903,
      actorUserId: 1,
      actorName: 'Aylin Admin',
      createdAt: isoDateTime(-8, 14),
    },
    {
      id: 1202,
      itemId: 206,
      itemName: 'Drawer Rail',
      itemType: 'Material',
      itemUnit: 'pack',
      movementType: 'Purchase Received',
      quantityChange: 4,
      stockBefore: 0,
      stockAfter: 4,
      reason: 'Purchase received',
      message: 'Drawer Rail was partially received from HZN-PO-0902.',
      relatedEntityType: 'purchaseOrder',
      relatedEntityId: 902,
      actorUserId: 2,
      actorName: 'Murat Manager',
      createdAt: isoDateTime(-3, 10),
    },
    {
      id: 1203,
      itemId: 204,
      itemName: 'Oak Board',
      itemType: 'Material',
      itemUnit: 'm',
      movementType: 'Material Used',
      quantityChange: -2.5,
      stockBefore: 20.5,
      stockAfter: 18,
      reason: 'Completed production',
      message: 'Oak Board was used for HZN-PRD-0703.',
      relatedEntityType: 'productionJob',
      relatedEntityId: 703,
      actorUserId: 1,
      actorName: 'Aylin Admin',
      createdAt: isoDateTime(-4, 16),
    },
    {
      id: 1204,
      itemId: 201,
      itemName: 'Modular Desk',
      itemType: 'Product',
      itemUnit: 'pcs',
      movementType: 'Production Completed',
      quantityChange: 1,
      stockBefore: 12,
      stockAfter: 13,
      reason: 'Completed production',
      message: 'Modular Desk was produced by HZN-PRD-0703.',
      relatedEntityType: 'productionJob',
      relatedEntityId: 703,
      actorUserId: 1,
      actorName: 'Aylin Admin',
      createdAt: isoDateTime(-4, 16),
    },
    {
      id: 1205,
      itemId: 201,
      itemName: 'Modular Desk',
      itemType: 'Product',
      itemUnit: 'pcs',
      movementType: 'Order Completed',
      quantityChange: -1,
      stockBefore: 13,
      stockAfter: 12,
      reason: 'Completed order',
      message: 'Modular Desk was used for HZN-ORD-0603.',
      relatedEntityType: 'order',
      relatedEntityId: 603,
      actorUserId: 1,
      actorName: 'Aylin Admin',
      createdAt: isoDateTime(-4, 17),
    },
    {
      id: 1206,
      itemId: 201,
      itemName: 'Modular Desk',
      itemType: 'Product',
      itemUnit: 'pcs',
      movementType: 'Customer Return',
      quantityChange: 1,
      stockBefore: 12,
      stockAfter: 13,
      reason: 'Returned item received',
      message: 'Modular Desk stock increased from customer return RET-1603.',
      relatedEntityType: 'return',
      relatedEntityId: 1603,
      actorUserId: 1,
      actorName: 'Aylin Admin',
      createdAt: isoDateTime(-2, 15),
    },
  ];

  const materialStockMovements: MaterialStockMovement[] = [
    {
      id: 1301,
      productionJobId: 703,
      materialItemId: 204,
      quantity: 2.5,
      movementType: 'Deduct',
      createdAt: isoDateTime(-4, 16),
    },
  ];

  const productStockMovements: ProductStockMovement[] = [
    {
      id: 1401,
      productionJobId: 703,
      productItemId: 201,
      quantity: 1,
      movementType: 'Add',
      createdAt: isoDateTime(-4, 16),
    },
  ];

  const activityLogs: ActivityLog[] = [
    {
      id: 1501,
      actorUserId: 3,
      actorName: 'Selin Sales',
      actionType: 'Created',
      title: 'Order created',
      message: 'HZN-ORD-0601 was created for Kaya Design Studio.',
      entityType: 'order',
      entityId: 601,
      relatedOrderId: 601,
      relatedProductionJobId: null,
      relatedTaskId: null,
      relatedRequestId: null,
      createdAt: isoDateTime(-6, 10),
      metadata: { entityLabel: 'HZN-ORD-0601' },
    },
    {
      id: 1502,
      actorUserId: 2,
      actorName: 'Murat Manager',
      actionType: 'Created',
      title: 'Production job started',
      message: 'HZN-PRD-0701 was opened for HZN-ORD-0601.',
      entityType: 'productionJob',
      entityId: 701,
      relatedOrderId: 601,
      relatedProductionJobId: 701,
      relatedTaskId: null,
      relatedRequestId: null,
      createdAt: isoDateTime(-4, 9),
      metadata: { entityLabel: 'HZN-PRD-0701' },
    },
    {
      id: 1503,
      actorUserId: 2,
      actorName: 'Murat Manager',
      actionType: 'Created',
      title: 'Task assigned',
      message: 'Assemble desk frames was assigned to Emre Worker.',
      entityType: 'task',
      entityId: 802,
      relatedOrderId: 601,
      relatedProductionJobId: 701,
      relatedTaskId: 802,
      relatedRequestId: null,
      createdAt: isoDateTime(-4, 10),
      metadata: { entityLabel: 'Assemble desk frames' },
    },
    {
      id: 1504,
      actorUserId: 2,
      actorName: 'Murat Manager',
      actionType: 'Updated',
      title: 'Purchase order partially received',
      message: 'HZN-PO-0902 received part of its drawer rail quantity.',
      entityType: 'purchaseOrder',
      entityId: 902,
      relatedOrderId: null,
      relatedProductionJobId: null,
      relatedTaskId: null,
      relatedRequestId: null,
      createdAt: isoDateTime(-3, 10),
      metadata: { entityLabel: 'HZN-PO-0902' },
    },
    {
      id: 1505,
      actorUserId: 4,
      actorName: 'Emre Worker',
      actionType: 'Requested',
      title: 'Reopen request sent',
      message: 'A task reopen request is waiting for review.',
      entityType: 'request',
      entityId: 1001,
      relatedOrderId: 603,
      relatedProductionJobId: 703,
      relatedTaskId: 806,
      relatedRequestId: 1001,
      createdAt: isoDateTime(-1, 9),
      metadata: { entityLabel: 'Reopen task request' },
    },
  ];

  const counters: Counter[] = [
    { name: 'companies', seq: 2 },
    { name: 'users', seq: 6 },
    { name: 'customers', seq: 103 },
    { name: 'products', seq: 210 },
    { name: 'suppliers', seq: 304 },
    { name: 'supplierMaterialLinks', seq: 406 },
    { name: 'materialRequirements', seq: 515 },
    { name: 'orders', seq: 606 },
    { name: 'quotations', seq: 505 },
    { name: 'shipments', seq: 2203 },
    { name: 'productionJobs', seq: 704 },
    { name: 'tasks', seq: 807 },
    { name: 'purchaseOrders', seq: 907 },
    { name: 'appRequests', seq: 1003 },
    { name: 'notifications', seq: 1104 },
    { name: 'inventoryMovements', seq: 1206 },
    { name: 'materialStockMovements', seq: 1301 },
    { name: 'productStockMovements', seq: 1401 },
    { name: 'activityLogs', seq: 1505 },
    { name: 'returns', seq: 1603 },
    { name: 'priceHistories', seq: 1712 },
    { name: 'stockLocations', seq: 1803 },
    { name: 'stockBalances', seq: 1910 },
    { name: 'stockTransfers', seq: 2001 },
    { name: 'exchangeRates', seq: 2103 },
    { name: 'financialRecords', seq: 2307 },
  ];

  return {
    companies,
    users,
    customers,
    items,
    priceHistories,
    suppliers,
    supplierMaterialLinks,
    exchangeRates,
    financialRecords,
    stockLocations,
    stockBalances,
    stockTransfers,
    materialRequirements,
    orders,
    quotations,
    shipments,
    productionJobs,
    tasks,
    purchaseOrders,
    returns,
    notifications,
    requests,
    activityLogs,
    inventoryMovements,
    materialStockMovements,
    productStockMovements,
    counters,
  };
}

function registerModels(): AppModels {
  return {
    companies: connection.model(Company.name, CompanySchema),
    users: connection.model(User.name, UserSchema),
    customers: connection.model(Customer.name, CustomerSchema),
    items: connection.model(Product.name, ProductSchema),
    priceHistories: connection.model(PriceHistory.name, PriceHistorySchema),
    suppliers: connection.model(Supplier.name, SupplierSchema),
    supplierMaterialLinks: connection.model(
      SupplierMaterialLink.name,
      SupplierMaterialLinkSchema,
    ),
    exchangeRates: connection.model(ExchangeRate.name, ExchangeRateSchema),
    financialRecords: connection.model(FinancialRecord.name, FinancialRecordSchema),
    stockLocations: connection.model(StockLocation.name, StockLocationSchema),
    stockBalances: connection.model(StockBalance.name, StockBalanceSchema),
    stockTransfers: connection.model(StockTransfer.name, StockTransferSchema),
    materialRequirements: connection.model(
      MaterialRequirement.name,
      MaterialRequirementSchema,
    ),
    orders: connection.model(Order.name, OrderSchema),
    quotations: connection.model(Quotation.name, QuotationSchema),
    shipments: connection.model(Shipment.name, ShipmentSchema),
    productionJobs: connection.model(ProductionJob.name, ProductionJobSchema),
    tasks: connection.model(Task.name, TaskSchema),
    purchaseOrders: connection.model(PurchaseOrder.name, PurchaseOrderSchema),
    returns: connection.model(CustomerReturn.name, CustomerReturnSchema),
    notifications: connection.model(Notification.name, NotificationSchema),
    requests: connection.model(AppRequest.name, AppRequestSchema),
    activityLogs: connection.model(ActivityLog.name, ActivityLogSchema),
    inventoryMovements: connection.model(
      InventoryMovement.name,
      InventoryMovementSchema,
    ),
    materialStockMovements: connection.model(
      MaterialStockMovement.name,
      MaterialStockMovementSchema,
    ),
    productStockMovements: connection.model(
      ProductStockMovement.name,
      ProductStockMovementSchema,
    ),
    counters: connection.model(Counter.name, CounterSchema),
  };
}

async function resetDemoData(models: AppModels): Promise<void> {
  await Promise.all([
    models.activityLogs.deleteMany({}),
    models.inventoryMovements.deleteMany({}),
    models.materialStockMovements.deleteMany({}),
    models.productStockMovements.deleteMany({}),
    models.notifications.deleteMany({}),
    models.requests.deleteMany({}),
    models.returns.deleteMany({}),
    models.tasks.deleteMany({}),
    models.productionJobs.deleteMany({}),
    models.shipments.deleteMany({}),
    models.quotations.deleteMany({}),
    models.orders.deleteMany({}),
    models.purchaseOrders.deleteMany({}),
    models.stockTransfers.deleteMany({}),
    models.stockBalances.deleteMany({}),
    models.stockLocations.deleteMany({}),
    models.supplierMaterialLinks.deleteMany({}),
    models.exchangeRates.deleteMany({}),
    models.financialRecords.deleteMany({}),
    models.suppliers.deleteMany({}),
    models.priceHistories.deleteMany({}),
    models.materialRequirements.deleteMany({}),
    models.items.deleteMany({}),
    models.customers.deleteMany({}),
    models.users.deleteMany({}),
    models.companies.deleteMany({}),
    models.counters.deleteMany({}),
  ]);
}

async function seedDemoData(models: AppModels): Promise<void> {
  const data = await buildDemoData();

  await models.companies.insertMany(data.companies);
  await models.users.insertMany(data.users);
  await models.customers.insertMany(data.customers);
  await models.items.insertMany(data.items);
  await models.priceHistories.insertMany(data.priceHistories);
  await models.suppliers.insertMany(data.suppliers);
  await models.supplierMaterialLinks.insertMany(data.supplierMaterialLinks);
  await models.exchangeRates.insertMany(data.exchangeRates);
  await models.financialRecords.insertMany(data.financialRecords);
  await models.stockLocations.insertMany(data.stockLocations);
  await models.stockBalances.insertMany(data.stockBalances);
  await models.stockTransfers.insertMany(data.stockTransfers);
  await models.materialRequirements.insertMany(data.materialRequirements);
  await models.orders.insertMany(data.orders);
  await models.quotations.insertMany(data.quotations);
  await models.shipments.insertMany(data.shipments);
  await models.productionJobs.insertMany(data.productionJobs);
  await models.tasks.insertMany(data.tasks);
  await models.purchaseOrders.insertMany(data.purchaseOrders);
  await models.returns.insertMany(data.returns);
  await models.requests.insertMany(data.requests);
  await models.notifications.insertMany(data.notifications);
  await models.inventoryMovements.insertMany(data.inventoryMovements);
  await models.materialStockMovements.insertMany(data.materialStockMovements);
  await models.productStockMovements.insertMany(data.productStockMovements);
  await models.activityLogs.insertMany(data.activityLogs);
  await models.counters.insertMany(data.counters);
}

function assertSafeDatabase(uri: string): void {
  const databaseName = uri.split('/').pop()?.split('?')[0] ?? '';

  if (
    databaseName !== 'horizon-one' &&
    process.env.HORIZON_DEMO_ALLOW_ANY_DB !== '1'
  ) {
    throw new Error(
      `Refusing to reset database "${databaseName}". Use horizon-one or set HORIZON_DEMO_ALLOW_ANY_DB=1 for a deliberate local demo reset.`,
    );
  }
}

async function run(): Promise<void> {
  const command = process.argv[2] ?? 'seed';
  const mongoUri = process.env.MONGO_URI ?? DEFAULT_MONGO_URI;

  assertSafeDatabase(mongoUri);
  await connect(mongoUri);

  const models = registerModels();

  if (command === 'reset') {
    await resetDemoData(models);
    console.log('Demo data reset complete.');
    return;
  }

  if (command !== 'seed') {
    throw new Error('Use "seed" or "reset".');
  }

  await resetDemoData(models);
  await seedDemoData(models);
  console.log('Demo data is ready.');
  console.log(`Demo password for all accounts: ${DEMO_PASSWORD}`);
}

run()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await connection.close();
  });
