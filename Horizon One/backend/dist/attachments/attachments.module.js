"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AttachmentsModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const activity_log_module_1 = require("../activity-log/activity-log.module");
const entity_access_service_1 = require("../collaboration/entity-access.service");
const counters_module_1 = require("../counters/counters.module");
const notifications_module_1 = require("../notifications/notifications.module");
const order_schema_1 = require("../orders/schemas/order.schema");
const product_schema_1 = require("../products/schemas/product.schema");
const production_job_schema_1 = require("../production-jobs/schemas/production-job.schema");
const purchase_order_schema_1 = require("../purchase-orders/schemas/purchase-order.schema");
const quotation_schema_1 = require("../quotations/schemas/quotation.schema");
const return_schema_1 = require("../returns/schemas/return.schema");
const request_schema_1 = require("../requests/schemas/request.schema");
const shipment_schema_1 = require("../shipments/schemas/shipment.schema");
const supplier_schema_1 = require("../suppliers/schemas/supplier.schema");
const task_schema_1 = require("../tasks/schemas/task.schema");
const attachments_controller_1 = require("./attachments.controller");
const attachments_service_1 = require("./attachments.service");
const attachment_schema_1 = require("./schemas/attachment.schema");
let AttachmentsModule = class AttachmentsModule {
};
exports.AttachmentsModule = AttachmentsModule;
exports.AttachmentsModule = AttachmentsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: attachment_schema_1.Attachment.name, schema: attachment_schema_1.AttachmentSchema },
                { name: order_schema_1.Order.name, schema: order_schema_1.OrderSchema },
                { name: production_job_schema_1.ProductionJob.name, schema: production_job_schema_1.ProductionJobSchema },
                { name: task_schema_1.Task.name, schema: task_schema_1.TaskSchema },
                { name: product_schema_1.Product.name, schema: product_schema_1.ProductSchema },
                { name: supplier_schema_1.Supplier.name, schema: supplier_schema_1.SupplierSchema },
                { name: purchase_order_schema_1.PurchaseOrder.name, schema: purchase_order_schema_1.PurchaseOrderSchema },
                { name: quotation_schema_1.Quotation.name, schema: quotation_schema_1.QuotationSchema },
                { name: return_schema_1.CustomerReturn.name, schema: return_schema_1.CustomerReturnSchema },
                { name: request_schema_1.AppRequest.name, schema: request_schema_1.AppRequestSchema },
                { name: shipment_schema_1.Shipment.name, schema: shipment_schema_1.ShipmentSchema },
            ]),
            counters_module_1.CountersModule,
            notifications_module_1.NotificationsModule,
            activity_log_module_1.ActivityLogModule,
        ],
        controllers: [attachments_controller_1.AttachmentsController],
        providers: [attachments_service_1.AttachmentsService, entity_access_service_1.EntityAccessService],
        exports: [attachments_service_1.AttachmentsService],
    })
], AttachmentsModule);
//# sourceMappingURL=attachments.module.js.map