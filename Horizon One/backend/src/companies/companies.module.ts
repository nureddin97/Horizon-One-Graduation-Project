import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CountersModule } from '../counters/counters.module';
import {
  ActivityLog,
  ActivityLogSchema,
} from '../activity-log/schemas/activity-log.schema';
import { Customer, CustomerSchema } from '../customers/schemas/customer.schema';
import {
  StockLocation,
  StockLocationSchema,
} from '../stock-locations/schemas/stock-location.schema';
import {
  InventoryMovement,
  InventoryMovementSchema,
} from '../inventory-movements/schemas/inventory-movement.schema';
import {
  MaterialRequirement,
  MaterialRequirementSchema,
} from '../material-requirements/schemas/material-requirement.schema';
import {
  MaterialStockMovement,
  MaterialStockMovementSchema,
} from '../material-stock-movements/schemas/material-stock-movement.schema';
import {
  Notification,
  NotificationSchema,
} from '../notifications/schemas/notification.schema';
import { Order, OrderSchema } from '../orders/schemas/order.schema';
import {
  ProductStockMovement,
  ProductStockMovementSchema,
} from '../product-stock-movements/schemas/product-stock-movement.schema';
import { Product, ProductSchema } from '../products/schemas/product.schema';
import {
  ProductionJob,
  ProductionJobSchema,
} from '../production-jobs/schemas/production-job.schema';
import {
  PurchaseOrder,
  PurchaseOrderSchema,
} from '../purchase-orders/schemas/purchase-order.schema';
import {
  AppRequest,
  AppRequestSchema,
} from '../requests/schemas/request.schema';
import {
  SupplierMaterialLink,
  SupplierMaterialLinkSchema,
} from '../supplier-material-links/schemas/supplier-material-link.schema';
import { Supplier, SupplierSchema } from '../suppliers/schemas/supplier.schema';
import { Task, TaskSchema } from '../tasks/schemas/task.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import { CompanyDataMigrationService } from './company-data-migration.service';
import { CompaniesController } from './companies.controller';
import { CompaniesService } from './companies.service';
import { Company, CompanySchema } from './schemas/company.schema';

@Module({
  imports: [
    CountersModule,
    MongooseModule.forFeature([
      { name: Company.name, schema: CompanySchema },
      { name: User.name, schema: UserSchema },
      { name: Customer.name, schema: CustomerSchema },
      { name: StockLocation.name, schema: StockLocationSchema },
      { name: Product.name, schema: ProductSchema },
      { name: Order.name, schema: OrderSchema },
      { name: ProductionJob.name, schema: ProductionJobSchema },
      { name: Task.name, schema: TaskSchema },
      { name: Supplier.name, schema: SupplierSchema },
      { name: SupplierMaterialLink.name, schema: SupplierMaterialLinkSchema },
      { name: PurchaseOrder.name, schema: PurchaseOrderSchema },
      { name: MaterialRequirement.name, schema: MaterialRequirementSchema },
      { name: InventoryMovement.name, schema: InventoryMovementSchema },
      { name: MaterialStockMovement.name, schema: MaterialStockMovementSchema },
      { name: ProductStockMovement.name, schema: ProductStockMovementSchema },
      { name: Notification.name, schema: NotificationSchema },
      { name: AppRequest.name, schema: AppRequestSchema },
      { name: ActivityLog.name, schema: ActivityLogSchema },
    ]),
  ],
  controllers: [CompaniesController],
  providers: [CompaniesService, CompanyDataMigrationService],
  exports: [CompaniesService],
})
export class CompaniesModule {}
