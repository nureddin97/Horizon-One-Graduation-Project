import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CustomersModule } from './customers/customers.module';
import { OrdersModule } from './orders/orders.module';
import { TasksModule } from './tasks/tasks.module';
import { UsersModule } from './users/users.module';
import { ProductionJobsModule } from './production-jobs/production-jobs.module';
import { NotificationsModule } from './notifications/notifications.module';
import { RequestsModule } from './requests/requests.module';
import { ActivityLogModule } from './activity-log/activity-log.module';
import { AuthModule } from './auth/auth.module';
import { ItemsModule } from './items/items.module';
import { MaterialRequirementsModule } from './material-requirements/material-requirements.module';
import { InventoryMovementsModule } from './inventory-movements/inventory-movements.module';
import { ManagementOverviewModule } from './management-overview/management-overview.module';
import { SuppliersModule } from './suppliers/suppliers.module';
import { PurchaseOrdersModule } from './purchase-orders/purchase-orders.module';
import { SupplierMaterialLinksModule } from './supplier-material-links/supplier-material-links.module';
import { CompaniesModule } from './companies/companies.module';
import { CommentsModule } from './comments/comments.module';
import { AttachmentsModule } from './attachments/attachments.module';
import { ReturnsModule } from './returns/returns.module';
import { StockLocationsModule } from './stock-locations/stock-locations.module';
import { ExchangeRatesModule } from './exchange-rates/exchange-rates.module';
import { QuotationsModule } from './quotations/quotations.module';
import { ShipmentsModule } from './shipments/shipments.module';
import { FinancialRecordsModule } from './financial-records/financial-records.module';
import { GlobalSearchModule } from './global-search/global-search.module';

@Module({
  imports: [
    MongooseModule.forRoot('mongodb://127.0.0.1:27017/horizon-one'),
    CompaniesModule,
    AuthModule,
    CustomersModule,
    ItemsModule,
    SuppliersModule,
    SupplierMaterialLinksModule,
    PurchaseOrdersModule,
    MaterialRequirementsModule,
    InventoryMovementsModule,
    ManagementOverviewModule,
    OrdersModule,
    TasksModule,
    UsersModule,
    ProductionJobsModule,
    NotificationsModule,
    RequestsModule,
    ActivityLogModule,
    CommentsModule,
    AttachmentsModule,
    ReturnsModule,
    StockLocationsModule,
    ExchangeRatesModule,
    QuotationsModule,
    ShipmentsModule,
    FinancialRecordsModule,
    GlobalSearchModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
