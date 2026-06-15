"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GlobalSearchModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const customer_schema_1 = require("../customers/schemas/customer.schema");
const financial_record_schema_1 = require("../financial-records/schemas/financial-record.schema");
const inventory_movement_schema_1 = require("../inventory-movements/schemas/inventory-movement.schema");
const order_schema_1 = require("../orders/schemas/order.schema");
const product_schema_1 = require("../products/schemas/product.schema");
const production_job_schema_1 = require("../production-jobs/schemas/production-job.schema");
const purchase_order_schema_1 = require("../purchase-orders/schemas/purchase-order.schema");
const quotation_schema_1 = require("../quotations/schemas/quotation.schema");
const request_schema_1 = require("../requests/schemas/request.schema");
const return_schema_1 = require("../returns/schemas/return.schema");
const shipment_schema_1 = require("../shipments/schemas/shipment.schema");
const stock_location_schema_1 = require("../stock-locations/schemas/stock-location.schema");
const stock_transfer_schema_1 = require("../stock-locations/schemas/stock-transfer.schema");
const supplier_schema_1 = require("../suppliers/schemas/supplier.schema");
const task_schema_1 = require("../tasks/schemas/task.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const global_search_controller_1 = require("./global-search.controller");
const global_search_service_1 = require("./global-search.service");
let GlobalSearchModule = class GlobalSearchModule {
};
exports.GlobalSearchModule = GlobalSearchModule;
exports.GlobalSearchModule = GlobalSearchModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: customer_schema_1.Customer.name, schema: customer_schema_1.CustomerSchema },
                { name: financial_record_schema_1.FinancialRecord.name, schema: financial_record_schema_1.FinancialRecordSchema },
                { name: inventory_movement_schema_1.InventoryMovement.name, schema: inventory_movement_schema_1.InventoryMovementSchema },
                { name: order_schema_1.Order.name, schema: order_schema_1.OrderSchema },
                { name: product_schema_1.Product.name, schema: product_schema_1.ProductSchema },
                { name: production_job_schema_1.ProductionJob.name, schema: production_job_schema_1.ProductionJobSchema },
                { name: purchase_order_schema_1.PurchaseOrder.name, schema: purchase_order_schema_1.PurchaseOrderSchema },
                { name: quotation_schema_1.Quotation.name, schema: quotation_schema_1.QuotationSchema },
                { name: request_schema_1.AppRequest.name, schema: request_schema_1.AppRequestSchema },
                { name: return_schema_1.CustomerReturn.name, schema: return_schema_1.CustomerReturnSchema },
                { name: shipment_schema_1.Shipment.name, schema: shipment_schema_1.ShipmentSchema },
                { name: stock_location_schema_1.StockLocation.name, schema: stock_location_schema_1.StockLocationSchema },
                { name: stock_transfer_schema_1.StockTransfer.name, schema: stock_transfer_schema_1.StockTransferSchema },
                { name: supplier_schema_1.Supplier.name, schema: supplier_schema_1.SupplierSchema },
                { name: task_schema_1.Task.name, schema: task_schema_1.TaskSchema },
                { name: user_schema_1.User.name, schema: user_schema_1.UserSchema },
            ]),
        ],
        controllers: [global_search_controller_1.GlobalSearchController],
        providers: [global_search_service_1.GlobalSearchService],
    })
], GlobalSearchModule);
//# sourceMappingURL=global-search.module.js.map