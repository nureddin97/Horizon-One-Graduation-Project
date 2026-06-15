"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PurchaseOrdersModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const purchase_orders_controller_1 = require("./purchase-orders.controller");
const purchase_orders_service_1 = require("./purchase-orders.service");
const purchase_order_schema_1 = require("./schemas/purchase-order.schema");
const supplier_schema_1 = require("../suppliers/schemas/supplier.schema");
const product_schema_1 = require("../products/schemas/product.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const notifications_module_1 = require("../notifications/notifications.module");
const activity_log_module_1 = require("../activity-log/activity-log.module");
const inventory_movements_module_1 = require("../inventory-movements/inventory-movements.module");
const purchase_order_planning_service_1 = require("./purchase-order-planning.service");
const supplier_material_links_module_1 = require("../supplier-material-links/supplier-material-links.module");
const counters_module_1 = require("../counters/counters.module");
const stock_locations_module_1 = require("../stock-locations/stock-locations.module");
const supplier_material_link_schema_1 = require("../supplier-material-links/schemas/supplier-material-link.schema");
const exchange_rates_module_1 = require("../exchange-rates/exchange-rates.module");
const financial_records_module_1 = require("../financial-records/financial-records.module");
let PurchaseOrdersModule = class PurchaseOrdersModule {
};
exports.PurchaseOrdersModule = PurchaseOrdersModule;
exports.PurchaseOrdersModule = PurchaseOrdersModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: purchase_order_schema_1.PurchaseOrder.name, schema: purchase_order_schema_1.PurchaseOrderSchema },
                { name: supplier_schema_1.Supplier.name, schema: supplier_schema_1.SupplierSchema },
                { name: product_schema_1.Product.name, schema: product_schema_1.ProductSchema },
                { name: user_schema_1.User.name, schema: user_schema_1.UserSchema },
                { name: supplier_material_link_schema_1.SupplierMaterialLink.name, schema: supplier_material_link_schema_1.SupplierMaterialLinkSchema },
            ]),
            notifications_module_1.NotificationsModule,
            activity_log_module_1.ActivityLogModule,
            inventory_movements_module_1.InventoryMovementsModule,
            supplier_material_links_module_1.SupplierMaterialLinksModule,
            counters_module_1.CountersModule,
            stock_locations_module_1.StockLocationsModule,
            exchange_rates_module_1.ExchangeRatesModule,
            financial_records_module_1.FinancialRecordsModule,
        ],
        controllers: [purchase_orders_controller_1.PurchaseOrdersController],
        providers: [purchase_orders_service_1.PurchaseOrdersService, purchase_order_planning_service_1.PurchaseOrderPlanningService],
        exports: [purchase_orders_service_1.PurchaseOrdersService, purchase_order_planning_service_1.PurchaseOrderPlanningService],
    })
], PurchaseOrdersModule);
//# sourceMappingURL=purchase-orders.module.js.map