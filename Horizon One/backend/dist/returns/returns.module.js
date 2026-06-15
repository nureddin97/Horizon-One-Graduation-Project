"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReturnsModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const activity_log_module_1 = require("../activity-log/activity-log.module");
const attachments_module_1 = require("../attachments/attachments.module");
const counters_module_1 = require("../counters/counters.module");
const inventory_movements_module_1 = require("../inventory-movements/inventory-movements.module");
const notifications_module_1 = require("../notifications/notifications.module");
const order_schema_1 = require("../orders/schemas/order.schema");
const product_schema_1 = require("../products/schemas/product.schema");
const stock_locations_module_1 = require("../stock-locations/stock-locations.module");
const exchange_rates_module_1 = require("../exchange-rates/exchange-rates.module");
const financial_records_module_1 = require("../financial-records/financial-records.module");
const user_schema_1 = require("../users/schemas/user.schema");
const returns_controller_1 = require("./returns.controller");
const returns_service_1 = require("./returns.service");
const return_schema_1 = require("./schemas/return.schema");
let ReturnsModule = class ReturnsModule {
};
exports.ReturnsModule = ReturnsModule;
exports.ReturnsModule = ReturnsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: return_schema_1.CustomerReturn.name, schema: return_schema_1.CustomerReturnSchema },
                { name: order_schema_1.Order.name, schema: order_schema_1.OrderSchema },
                { name: product_schema_1.Product.name, schema: product_schema_1.ProductSchema },
                { name: user_schema_1.User.name, schema: user_schema_1.UserSchema },
            ]),
            inventory_movements_module_1.InventoryMovementsModule,
            stock_locations_module_1.StockLocationsModule,
            notifications_module_1.NotificationsModule,
            activity_log_module_1.ActivityLogModule,
            attachments_module_1.AttachmentsModule,
            counters_module_1.CountersModule,
            exchange_rates_module_1.ExchangeRatesModule,
            financial_records_module_1.FinancialRecordsModule,
        ],
        controllers: [returns_controller_1.ReturnsController],
        providers: [returns_service_1.ReturnsService],
        exports: [returns_service_1.ReturnsService],
    })
], ReturnsModule);
//# sourceMappingURL=returns.module.js.map