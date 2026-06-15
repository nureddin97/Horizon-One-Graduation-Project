"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CompaniesModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const counters_module_1 = require("../counters/counters.module");
const activity_log_schema_1 = require("../activity-log/schemas/activity-log.schema");
const customer_schema_1 = require("../customers/schemas/customer.schema");
const stock_location_schema_1 = require("../stock-locations/schemas/stock-location.schema");
const inventory_movement_schema_1 = require("../inventory-movements/schemas/inventory-movement.schema");
const material_requirement_schema_1 = require("../material-requirements/schemas/material-requirement.schema");
const material_stock_movement_schema_1 = require("../material-stock-movements/schemas/material-stock-movement.schema");
const notification_schema_1 = require("../notifications/schemas/notification.schema");
const order_schema_1 = require("../orders/schemas/order.schema");
const product_stock_movement_schema_1 = require("../product-stock-movements/schemas/product-stock-movement.schema");
const product_schema_1 = require("../products/schemas/product.schema");
const production_job_schema_1 = require("../production-jobs/schemas/production-job.schema");
const purchase_order_schema_1 = require("../purchase-orders/schemas/purchase-order.schema");
const request_schema_1 = require("../requests/schemas/request.schema");
const supplier_material_link_schema_1 = require("../supplier-material-links/schemas/supplier-material-link.schema");
const supplier_schema_1 = require("../suppliers/schemas/supplier.schema");
const task_schema_1 = require("../tasks/schemas/task.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const company_data_migration_service_1 = require("./company-data-migration.service");
const companies_controller_1 = require("./companies.controller");
const companies_service_1 = require("./companies.service");
const company_schema_1 = require("./schemas/company.schema");
let CompaniesModule = class CompaniesModule {
};
exports.CompaniesModule = CompaniesModule;
exports.CompaniesModule = CompaniesModule = __decorate([
    (0, common_1.Module)({
        imports: [
            counters_module_1.CountersModule,
            mongoose_1.MongooseModule.forFeature([
                { name: company_schema_1.Company.name, schema: company_schema_1.CompanySchema },
                { name: user_schema_1.User.name, schema: user_schema_1.UserSchema },
                { name: customer_schema_1.Customer.name, schema: customer_schema_1.CustomerSchema },
                { name: stock_location_schema_1.StockLocation.name, schema: stock_location_schema_1.StockLocationSchema },
                { name: product_schema_1.Product.name, schema: product_schema_1.ProductSchema },
                { name: order_schema_1.Order.name, schema: order_schema_1.OrderSchema },
                { name: production_job_schema_1.ProductionJob.name, schema: production_job_schema_1.ProductionJobSchema },
                { name: task_schema_1.Task.name, schema: task_schema_1.TaskSchema },
                { name: supplier_schema_1.Supplier.name, schema: supplier_schema_1.SupplierSchema },
                { name: supplier_material_link_schema_1.SupplierMaterialLink.name, schema: supplier_material_link_schema_1.SupplierMaterialLinkSchema },
                { name: purchase_order_schema_1.PurchaseOrder.name, schema: purchase_order_schema_1.PurchaseOrderSchema },
                { name: material_requirement_schema_1.MaterialRequirement.name, schema: material_requirement_schema_1.MaterialRequirementSchema },
                { name: inventory_movement_schema_1.InventoryMovement.name, schema: inventory_movement_schema_1.InventoryMovementSchema },
                { name: material_stock_movement_schema_1.MaterialStockMovement.name, schema: material_stock_movement_schema_1.MaterialStockMovementSchema },
                { name: product_stock_movement_schema_1.ProductStockMovement.name, schema: product_stock_movement_schema_1.ProductStockMovementSchema },
                { name: notification_schema_1.Notification.name, schema: notification_schema_1.NotificationSchema },
                { name: request_schema_1.AppRequest.name, schema: request_schema_1.AppRequestSchema },
                { name: activity_log_schema_1.ActivityLog.name, schema: activity_log_schema_1.ActivityLogSchema },
            ]),
        ],
        controllers: [companies_controller_1.CompaniesController],
        providers: [companies_service_1.CompaniesService, company_data_migration_service_1.CompanyDataMigrationService],
        exports: [companies_service_1.CompaniesService],
    })
], CompaniesModule);
//# sourceMappingURL=companies.module.js.map