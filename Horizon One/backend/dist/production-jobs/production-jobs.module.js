"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductionJobsModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const production_jobs_controller_1 = require("./production-jobs.controller");
const production_jobs_service_1 = require("./production-jobs.service");
const production_job_schema_1 = require("./schemas/production-job.schema");
const order_schema_1 = require("../orders/schemas/order.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const task_schema_1 = require("../tasks/schemas/task.schema");
const product_schema_1 = require("../products/schemas/product.schema");
const notifications_module_1 = require("../notifications/notifications.module");
const activity_log_module_1 = require("../activity-log/activity-log.module");
const material_requirements_module_1 = require("../material-requirements/material-requirements.module");
const material_stock_movements_module_1 = require("../material-stock-movements/material-stock-movements.module");
const product_stock_movements_module_1 = require("../product-stock-movements/product-stock-movements.module");
const inventory_movements_module_1 = require("../inventory-movements/inventory-movements.module");
const counters_module_1 = require("../counters/counters.module");
const stock_locations_module_1 = require("../stock-locations/stock-locations.module");
let ProductionJobsModule = class ProductionJobsModule {
};
exports.ProductionJobsModule = ProductionJobsModule;
exports.ProductionJobsModule = ProductionJobsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: production_job_schema_1.ProductionJob.name, schema: production_job_schema_1.ProductionJobSchema },
                { name: order_schema_1.Order.name, schema: order_schema_1.OrderSchema },
                { name: user_schema_1.User.name, schema: user_schema_1.UserSchema },
                { name: task_schema_1.Task.name, schema: task_schema_1.TaskSchema },
                { name: product_schema_1.Product.name, schema: product_schema_1.ProductSchema },
            ]),
            notifications_module_1.NotificationsModule,
            activity_log_module_1.ActivityLogModule,
            material_requirements_module_1.MaterialRequirementsModule,
            material_stock_movements_module_1.MaterialStockMovementsModule,
            product_stock_movements_module_1.ProductStockMovementsModule,
            inventory_movements_module_1.InventoryMovementsModule,
            counters_module_1.CountersModule,
            stock_locations_module_1.StockLocationsModule,
        ],
        controllers: [production_jobs_controller_1.ProductionJobsController],
        providers: [production_jobs_service_1.ProductionJobsService],
        exports: [production_jobs_service_1.ProductionJobsService],
    })
], ProductionJobsModule);
//# sourceMappingURL=production-jobs.module.js.map