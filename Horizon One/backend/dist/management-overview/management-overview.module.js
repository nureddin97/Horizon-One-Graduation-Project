"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ManagementOverviewModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const activity_log_schema_1 = require("../activity-log/schemas/activity-log.schema");
const inventory_movement_schema_1 = require("../inventory-movements/schemas/inventory-movement.schema");
const material_requirements_module_1 = require("../material-requirements/material-requirements.module");
const order_schema_1 = require("../orders/schemas/order.schema");
const production_job_schema_1 = require("../production-jobs/schemas/production-job.schema");
const product_schema_1 = require("../products/schemas/product.schema");
const purchase_order_schema_1 = require("../purchase-orders/schemas/purchase-order.schema");
const request_schema_1 = require("../requests/schemas/request.schema");
const supplier_schema_1 = require("../suppliers/schemas/supplier.schema");
const supplier_material_link_schema_1 = require("../supplier-material-links/schemas/supplier-material-link.schema");
const task_schema_1 = require("../tasks/schemas/task.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const management_overview_controller_1 = require("./management-overview.controller");
const management_overview_service_1 = require("./management-overview.service");
const price_history_module_1 = require("../price-history/price-history.module");
let ManagementOverviewModule = class ManagementOverviewModule {
};
exports.ManagementOverviewModule = ManagementOverviewModule;
exports.ManagementOverviewModule = ManagementOverviewModule = __decorate([
    (0, common_1.Module)({
        imports: [
            material_requirements_module_1.MaterialRequirementsModule,
            price_history_module_1.PriceHistoryModule,
            mongoose_1.MongooseModule.forFeature([
                { name: user_schema_1.User.name, schema: user_schema_1.UserSchema },
                { name: order_schema_1.Order.name, schema: order_schema_1.OrderSchema },
                { name: production_job_schema_1.ProductionJob.name, schema: production_job_schema_1.ProductionJobSchema },
                { name: task_schema_1.Task.name, schema: task_schema_1.TaskSchema },
                { name: product_schema_1.Product.name, schema: product_schema_1.ProductSchema },
                { name: supplier_schema_1.Supplier.name, schema: supplier_schema_1.SupplierSchema },
                { name: supplier_material_link_schema_1.SupplierMaterialLink.name, schema: supplier_material_link_schema_1.SupplierMaterialLinkSchema },
                { name: purchase_order_schema_1.PurchaseOrder.name, schema: purchase_order_schema_1.PurchaseOrderSchema },
                { name: request_schema_1.AppRequest.name, schema: request_schema_1.AppRequestSchema },
                { name: activity_log_schema_1.ActivityLog.name, schema: activity_log_schema_1.ActivityLogSchema },
                { name: inventory_movement_schema_1.InventoryMovement.name, schema: inventory_movement_schema_1.InventoryMovementSchema },
            ]),
        ],
        controllers: [management_overview_controller_1.ManagementOverviewController],
        providers: [management_overview_service_1.ManagementOverviewService],
    })
], ManagementOverviewModule);
//# sourceMappingURL=management-overview.module.js.map