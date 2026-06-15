"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SuppliersModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const suppliers_controller_1 = require("./suppliers.controller");
const suppliers_service_1 = require("./suppliers.service");
const supplier_schema_1 = require("./schemas/supplier.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const purchase_order_schema_1 = require("../purchase-orders/schemas/purchase-order.schema");
const product_schema_1 = require("../products/schemas/product.schema");
const supplier_material_link_schema_1 = require("../supplier-material-links/schemas/supplier-material-link.schema");
const activity_log_module_1 = require("../activity-log/activity-log.module");
const counters_module_1 = require("../counters/counters.module");
const exchange_rates_module_1 = require("../exchange-rates/exchange-rates.module");
let SuppliersModule = class SuppliersModule {
};
exports.SuppliersModule = SuppliersModule;
exports.SuppliersModule = SuppliersModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: supplier_schema_1.Supplier.name, schema: supplier_schema_1.SupplierSchema },
                { name: user_schema_1.User.name, schema: user_schema_1.UserSchema },
                { name: purchase_order_schema_1.PurchaseOrder.name, schema: purchase_order_schema_1.PurchaseOrderSchema },
                { name: product_schema_1.Product.name, schema: product_schema_1.ProductSchema },
                { name: supplier_material_link_schema_1.SupplierMaterialLink.name, schema: supplier_material_link_schema_1.SupplierMaterialLinkSchema },
            ]),
            activity_log_module_1.ActivityLogModule,
            counters_module_1.CountersModule,
            exchange_rates_module_1.ExchangeRatesModule,
        ],
        controllers: [suppliers_controller_1.SuppliersController],
        providers: [suppliers_service_1.SuppliersService],
        exports: [suppliers_service_1.SuppliersService],
    })
], SuppliersModule);
//# sourceMappingURL=suppliers.module.js.map