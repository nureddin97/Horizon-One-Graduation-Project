"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CompanyDataMigrationService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const activity_log_schema_1 = require("../activity-log/schemas/activity-log.schema");
const customer_schema_1 = require("../customers/schemas/customer.schema");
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
const company_constants_1 = require("./company.constants");
let CompanyDataMigrationService = class CompanyDataMigrationService {
    userModel;
    customerModel;
    productModel;
    orderModel;
    productionJobModel;
    taskModel;
    supplierModel;
    supplierMaterialLinkModel;
    purchaseOrderModel;
    materialRequirementModel;
    inventoryMovementModel;
    materialStockMovementModel;
    productStockMovementModel;
    notificationModel;
    requestModel;
    activityLogModel;
    constructor(userModel, customerModel, productModel, orderModel, productionJobModel, taskModel, supplierModel, supplierMaterialLinkModel, purchaseOrderModel, materialRequirementModel, inventoryMovementModel, materialStockMovementModel, productStockMovementModel, notificationModel, requestModel, activityLogModel) {
        this.userModel = userModel;
        this.customerModel = customerModel;
        this.productModel = productModel;
        this.orderModel = orderModel;
        this.productionJobModel = productionJobModel;
        this.taskModel = taskModel;
        this.supplierModel = supplierModel;
        this.supplierMaterialLinkModel = supplierMaterialLinkModel;
        this.purchaseOrderModel = purchaseOrderModel;
        this.materialRequirementModel = materialRequirementModel;
        this.inventoryMovementModel = inventoryMovementModel;
        this.materialStockMovementModel = materialStockMovementModel;
        this.productStockMovementModel = productStockMovementModel;
        this.notificationModel = notificationModel;
        this.requestModel = requestModel;
        this.activityLogModel = activityLogModel;
    }
    async onModuleInit() {
        await Promise.all([
            this.assignDefaultCompany(this.userModel),
            this.assignDefaultCompany(this.customerModel),
            this.assignDefaultCompany(this.productModel),
            this.assignDefaultCompany(this.orderModel),
            this.assignDefaultCompany(this.productionJobModel),
            this.assignDefaultCompany(this.taskModel),
            this.assignDefaultCompany(this.supplierModel),
            this.assignDefaultCompany(this.supplierMaterialLinkModel),
            this.assignDefaultCompany(this.purchaseOrderModel),
            this.assignDefaultCompany(this.materialRequirementModel),
            this.assignDefaultCompany(this.inventoryMovementModel),
            this.assignDefaultCompany(this.materialStockMovementModel),
            this.assignDefaultCompany(this.productStockMovementModel),
            this.assignDefaultCompany(this.notificationModel),
            this.assignDefaultCompany(this.requestModel),
            this.assignDefaultCompany(this.activityLogModel),
        ]);
    }
    assignDefaultCompany(model) {
        return model.updateMany({
            $or: [
                { companyId: { $exists: false } },
                { companyId: null },
                { companyId: { $lte: 0 } },
            ],
        }, { $set: { companyId: company_constants_1.DEFAULT_COMPANY_ID } });
    }
};
exports.CompanyDataMigrationService = CompanyDataMigrationService;
exports.CompanyDataMigrationService = CompanyDataMigrationService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __param(1, (0, mongoose_1.InjectModel)(customer_schema_1.Customer.name)),
    __param(2, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __param(3, (0, mongoose_1.InjectModel)(order_schema_1.Order.name)),
    __param(4, (0, mongoose_1.InjectModel)(production_job_schema_1.ProductionJob.name)),
    __param(5, (0, mongoose_1.InjectModel)(task_schema_1.Task.name)),
    __param(6, (0, mongoose_1.InjectModel)(supplier_schema_1.Supplier.name)),
    __param(7, (0, mongoose_1.InjectModel)(supplier_material_link_schema_1.SupplierMaterialLink.name)),
    __param(8, (0, mongoose_1.InjectModel)(purchase_order_schema_1.PurchaseOrder.name)),
    __param(9, (0, mongoose_1.InjectModel)(material_requirement_schema_1.MaterialRequirement.name)),
    __param(10, (0, mongoose_1.InjectModel)(inventory_movement_schema_1.InventoryMovement.name)),
    __param(11, (0, mongoose_1.InjectModel)(material_stock_movement_schema_1.MaterialStockMovement.name)),
    __param(12, (0, mongoose_1.InjectModel)(product_stock_movement_schema_1.ProductStockMovement.name)),
    __param(13, (0, mongoose_1.InjectModel)(notification_schema_1.Notification.name)),
    __param(14, (0, mongoose_1.InjectModel)(request_schema_1.AppRequest.name)),
    __param(15, (0, mongoose_1.InjectModel)(activity_log_schema_1.ActivityLog.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model])
], CompanyDataMigrationService);
//# sourceMappingURL=company-data-migration.service.js.map