"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const customers_module_1 = require("./customers/customers.module");
const orders_module_1 = require("./orders/orders.module");
const tasks_module_1 = require("./tasks/tasks.module");
const users_module_1 = require("./users/users.module");
const production_jobs_module_1 = require("./production-jobs/production-jobs.module");
const notifications_module_1 = require("./notifications/notifications.module");
const requests_module_1 = require("./requests/requests.module");
const activity_log_module_1 = require("./activity-log/activity-log.module");
const auth_module_1 = require("./auth/auth.module");
const items_module_1 = require("./items/items.module");
const material_requirements_module_1 = require("./material-requirements/material-requirements.module");
const inventory_movements_module_1 = require("./inventory-movements/inventory-movements.module");
const management_overview_module_1 = require("./management-overview/management-overview.module");
const suppliers_module_1 = require("./suppliers/suppliers.module");
const purchase_orders_module_1 = require("./purchase-orders/purchase-orders.module");
const supplier_material_links_module_1 = require("./supplier-material-links/supplier-material-links.module");
const companies_module_1 = require("./companies/companies.module");
const comments_module_1 = require("./comments/comments.module");
const attachments_module_1 = require("./attachments/attachments.module");
const returns_module_1 = require("./returns/returns.module");
const stock_locations_module_1 = require("./stock-locations/stock-locations.module");
const exchange_rates_module_1 = require("./exchange-rates/exchange-rates.module");
const quotations_module_1 = require("./quotations/quotations.module");
const shipments_module_1 = require("./shipments/shipments.module");
const financial_records_module_1 = require("./financial-records/financial-records.module");
const global_search_module_1 = require("./global-search/global-search.module");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forRoot('mongodb://127.0.0.1:27017/horizon-one'),
            companies_module_1.CompaniesModule,
            auth_module_1.AuthModule,
            customers_module_1.CustomersModule,
            items_module_1.ItemsModule,
            suppliers_module_1.SuppliersModule,
            supplier_material_links_module_1.SupplierMaterialLinksModule,
            purchase_orders_module_1.PurchaseOrdersModule,
            material_requirements_module_1.MaterialRequirementsModule,
            inventory_movements_module_1.InventoryMovementsModule,
            management_overview_module_1.ManagementOverviewModule,
            orders_module_1.OrdersModule,
            tasks_module_1.TasksModule,
            users_module_1.UsersModule,
            production_jobs_module_1.ProductionJobsModule,
            notifications_module_1.NotificationsModule,
            requests_module_1.RequestsModule,
            activity_log_module_1.ActivityLogModule,
            comments_module_1.CommentsModule,
            attachments_module_1.AttachmentsModule,
            returns_module_1.ReturnsModule,
            stock_locations_module_1.StockLocationsModule,
            exchange_rates_module_1.ExchangeRatesModule,
            quotations_module_1.QuotationsModule,
            shipments_module_1.ShipmentsModule,
            financial_records_module_1.FinancialRecordsModule,
            global_search_module_1.GlobalSearchModule,
        ],
        controllers: [],
        providers: [],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map