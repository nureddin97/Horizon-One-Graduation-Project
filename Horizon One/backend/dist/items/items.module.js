"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ItemsModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const items_controller_1 = require("./items.controller");
const items_service_1 = require("./items.service");
const product_schema_1 = require("../products/schemas/product.schema");
const order_schema_1 = require("../orders/schemas/order.schema");
const material_requirement_schema_1 = require("../material-requirements/schemas/material-requirement.schema");
const inventory_movements_module_1 = require("../inventory-movements/inventory-movements.module");
const activity_log_module_1 = require("../activity-log/activity-log.module");
const purchase_orders_module_1 = require("../purchase-orders/purchase-orders.module");
const supplier_material_links_module_1 = require("../supplier-material-links/supplier-material-links.module");
const counters_module_1 = require("../counters/counters.module");
const price_history_module_1 = require("../price-history/price-history.module");
const stock_locations_module_1 = require("../stock-locations/stock-locations.module");
let ItemsModule = class ItemsModule {
};
exports.ItemsModule = ItemsModule;
exports.ItemsModule = ItemsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: product_schema_1.Product.name, schema: product_schema_1.ProductSchema },
                { name: order_schema_1.Order.name, schema: order_schema_1.OrderSchema },
                { name: material_requirement_schema_1.MaterialRequirement.name, schema: material_requirement_schema_1.MaterialRequirementSchema },
            ]),
            inventory_movements_module_1.InventoryMovementsModule,
            activity_log_module_1.ActivityLogModule,
            purchase_orders_module_1.PurchaseOrdersModule,
            supplier_material_links_module_1.SupplierMaterialLinksModule,
            counters_module_1.CountersModule,
            price_history_module_1.PriceHistoryModule,
            stock_locations_module_1.StockLocationsModule,
        ],
        controllers: [items_controller_1.ItemsController],
        providers: [items_service_1.ItemsService],
    })
], ItemsModule);
//# sourceMappingURL=items.module.js.map