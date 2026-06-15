"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ActivityLogModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const activity_log_controller_1 = require("./activity-log.controller");
const activity_log_service_1 = require("./activity-log.service");
const activity_log_schema_1 = require("./schemas/activity-log.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const order_schema_1 = require("../orders/schemas/order.schema");
const production_job_schema_1 = require("../production-jobs/schemas/production-job.schema");
const task_schema_1 = require("../tasks/schemas/task.schema");
const request_schema_1 = require("../requests/schemas/request.schema");
const product_schema_1 = require("../products/schemas/product.schema");
const supplier_schema_1 = require("../suppliers/schemas/supplier.schema");
const purchase_order_schema_1 = require("../purchase-orders/schemas/purchase-order.schema");
const return_schema_1 = require("../returns/schemas/return.schema");
const quotation_schema_1 = require("../quotations/schemas/quotation.schema");
const shipment_schema_1 = require("../shipments/schemas/shipment.schema");
const financial_record_schema_1 = require("../financial-records/schemas/financial-record.schema");
const counters_module_1 = require("../counters/counters.module");
let ActivityLogModule = class ActivityLogModule {
};
exports.ActivityLogModule = ActivityLogModule;
exports.ActivityLogModule = ActivityLogModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: activity_log_schema_1.ActivityLog.name, schema: activity_log_schema_1.ActivityLogSchema },
                { name: user_schema_1.User.name, schema: user_schema_1.UserSchema },
                { name: order_schema_1.Order.name, schema: order_schema_1.OrderSchema },
                { name: production_job_schema_1.ProductionJob.name, schema: production_job_schema_1.ProductionJobSchema },
                { name: task_schema_1.Task.name, schema: task_schema_1.TaskSchema },
                { name: request_schema_1.AppRequest.name, schema: request_schema_1.AppRequestSchema },
                { name: product_schema_1.Product.name, schema: product_schema_1.ProductSchema },
                { name: supplier_schema_1.Supplier.name, schema: supplier_schema_1.SupplierSchema },
                { name: purchase_order_schema_1.PurchaseOrder.name, schema: purchase_order_schema_1.PurchaseOrderSchema },
                { name: return_schema_1.CustomerReturn.name, schema: return_schema_1.CustomerReturnSchema },
                { name: quotation_schema_1.Quotation.name, schema: quotation_schema_1.QuotationSchema },
                { name: shipment_schema_1.Shipment.name, schema: shipment_schema_1.ShipmentSchema },
                { name: financial_record_schema_1.FinancialRecord.name, schema: financial_record_schema_1.FinancialRecordSchema },
            ]),
            counters_module_1.CountersModule,
        ],
        controllers: [activity_log_controller_1.ActivityLogController],
        providers: [activity_log_service_1.ActivityLogService],
        exports: [activity_log_service_1.ActivityLogService],
    })
], ActivityLogModule);
//# sourceMappingURL=activity-log.module.js.map