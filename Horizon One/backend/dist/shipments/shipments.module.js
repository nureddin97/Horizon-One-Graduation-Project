"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShipmentsModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const activity_log_module_1 = require("../activity-log/activity-log.module");
const attachments_module_1 = require("../attachments/attachments.module");
const counters_module_1 = require("../counters/counters.module");
const notifications_module_1 = require("../notifications/notifications.module");
const order_schema_1 = require("../orders/schemas/order.schema");
const production_job_schema_1 = require("../production-jobs/schemas/production-job.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const shipment_schema_1 = require("./schemas/shipment.schema");
const shipments_controller_1 = require("./shipments.controller");
const shipments_service_1 = require("./shipments.service");
let ShipmentsModule = class ShipmentsModule {
};
exports.ShipmentsModule = ShipmentsModule;
exports.ShipmentsModule = ShipmentsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: shipment_schema_1.Shipment.name, schema: shipment_schema_1.ShipmentSchema },
                { name: order_schema_1.Order.name, schema: order_schema_1.OrderSchema },
                { name: production_job_schema_1.ProductionJob.name, schema: production_job_schema_1.ProductionJobSchema },
                { name: user_schema_1.User.name, schema: user_schema_1.UserSchema },
            ]),
            attachments_module_1.AttachmentsModule,
            counters_module_1.CountersModule,
            activity_log_module_1.ActivityLogModule,
            notifications_module_1.NotificationsModule,
        ],
        controllers: [shipments_controller_1.ShipmentsController],
        providers: [shipments_service_1.ShipmentsService],
        exports: [shipments_service_1.ShipmentsService],
    })
], ShipmentsModule);
//# sourceMappingURL=shipments.module.js.map