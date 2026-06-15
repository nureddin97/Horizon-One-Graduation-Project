"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RequestsModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const requests_controller_1 = require("./requests.controller");
const requests_service_1 = require("./requests.service");
const request_schema_1 = require("./schemas/request.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const task_schema_1 = require("../tasks/schemas/task.schema");
const order_schema_1 = require("../orders/schemas/order.schema");
const production_job_schema_1 = require("../production-jobs/schemas/production-job.schema");
const notifications_module_1 = require("../notifications/notifications.module");
const tasks_module_1 = require("../tasks/tasks.module");
const activity_log_module_1 = require("../activity-log/activity-log.module");
const orders_module_1 = require("../orders/orders.module");
const production_jobs_module_1 = require("../production-jobs/production-jobs.module");
const counters_module_1 = require("../counters/counters.module");
let RequestsModule = class RequestsModule {
};
exports.RequestsModule = RequestsModule;
exports.RequestsModule = RequestsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: request_schema_1.AppRequest.name, schema: request_schema_1.AppRequestSchema },
                { name: user_schema_1.User.name, schema: user_schema_1.UserSchema },
                { name: task_schema_1.Task.name, schema: task_schema_1.TaskSchema },
                { name: order_schema_1.Order.name, schema: order_schema_1.OrderSchema },
                { name: production_job_schema_1.ProductionJob.name, schema: production_job_schema_1.ProductionJobSchema },
            ]),
            notifications_module_1.NotificationsModule,
            tasks_module_1.TasksModule,
            activity_log_module_1.ActivityLogModule,
            orders_module_1.OrdersModule,
            production_jobs_module_1.ProductionJobsModule,
            counters_module_1.CountersModule,
        ],
        controllers: [requests_controller_1.RequestsController],
        providers: [requests_service_1.RequestsService],
    })
], RequestsModule);
//# sourceMappingURL=requests.module.js.map