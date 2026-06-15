"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrdersModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const orders_controller_1 = require("./orders.controller");
const orders_service_1 = require("./orders.service");
const order_schema_1 = require("./schemas/order.schema");
const product_schema_1 = require("../products/schemas/product.schema");
const customer_schema_1 = require("../customers/schemas/customer.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const production_job_schema_1 = require("../production-jobs/schemas/production-job.schema");
const task_schema_1 = require("../tasks/schemas/task.schema");
const notifications_module_1 = require("../notifications/notifications.module");
const activity_log_module_1 = require("../activity-log/activity-log.module");
const inventory_movements_module_1 = require("../inventory-movements/inventory-movements.module");
const counters_module_1 = require("../counters/counters.module");
const stock_locations_module_1 = require("../stock-locations/stock-locations.module");
const exchange_rates_module_1 = require("../exchange-rates/exchange-rates.module");
const financial_records_module_1 = require("../financial-records/financial-records.module");
const production_jobs_module_1 = require("../production-jobs/production-jobs.module");
const shipment_schema_1 = require("../shipments/schemas/shipment.schema");
const return_schema_1 = require("../returns/schemas/return.schema");
let OrdersModule = class OrdersModule {
};
exports.OrdersModule = OrdersModule;
exports.OrdersModule = OrdersModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: order_schema_1.Order.name, schema: order_schema_1.OrderSchema },
                { name: product_schema_1.Product.name, schema: product_schema_1.ProductSchema },
                { name: customer_schema_1.Customer.name, schema: customer_schema_1.CustomerSchema },
                { name: user_schema_1.User.name, schema: user_schema_1.UserSchema },
                { name: production_job_schema_1.ProductionJob.name, schema: production_job_schema_1.ProductionJobSchema },
                { name: task_schema_1.Task.name, schema: task_schema_1.TaskSchema },
                { name: shipment_schema_1.Shipment.name, schema: shipment_schema_1.ShipmentSchema },
                { name: return_schema_1.CustomerReturn.name, schema: return_schema_1.CustomerReturnSchema },
            ]),
            notifications_module_1.NotificationsModule,
            activity_log_module_1.ActivityLogModule,
            inventory_movements_module_1.InventoryMovementsModule,
            counters_module_1.CountersModule,
            stock_locations_module_1.StockLocationsModule,
            exchange_rates_module_1.ExchangeRatesModule,
            financial_records_module_1.FinancialRecordsModule,
            production_jobs_module_1.ProductionJobsModule,
        ],
        controllers: [orders_controller_1.OrdersController],
        providers: [orders_service_1.OrdersService],
        exports: [orders_service_1.OrdersService],
    })
], OrdersModule);
//# sourceMappingURL=orders.module.js.map