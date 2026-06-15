import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  ActivityLog,
  ActivityLogSchema,
} from '../activity-log/schemas/activity-log.schema';
import {
  InventoryMovement,
  InventoryMovementSchema,
} from '../inventory-movements/schemas/inventory-movement.schema';
import { MaterialRequirementsModule } from '../material-requirements/material-requirements.module';
import { Order, OrderSchema } from '../orders/schemas/order.schema';
import {
  ProductionJob,
  ProductionJobSchema,
} from '../production-jobs/schemas/production-job.schema';
import { Product, ProductSchema } from '../products/schemas/product.schema';
import {
  PurchaseOrder,
  PurchaseOrderSchema,
} from '../purchase-orders/schemas/purchase-order.schema';
import {
  AppRequest,
  AppRequestSchema,
} from '../requests/schemas/request.schema';
import { Supplier, SupplierSchema } from '../suppliers/schemas/supplier.schema';
import {
  SupplierMaterialLink,
  SupplierMaterialLinkSchema,
} from '../supplier-material-links/schemas/supplier-material-link.schema';
import { Task, TaskSchema } from '../tasks/schemas/task.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import { ManagementOverviewController } from './management-overview.controller';
import { ManagementOverviewService } from './management-overview.service';
import { PriceHistoryModule } from '../price-history/price-history.module';

@Module({
  imports: [
    MaterialRequirementsModule,
    PriceHistoryModule,
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Order.name, schema: OrderSchema },
      { name: ProductionJob.name, schema: ProductionJobSchema },
      { name: Task.name, schema: TaskSchema },
      { name: Product.name, schema: ProductSchema },
      { name: Supplier.name, schema: SupplierSchema },
      { name: SupplierMaterialLink.name, schema: SupplierMaterialLinkSchema },
      { name: PurchaseOrder.name, schema: PurchaseOrderSchema },
      { name: AppRequest.name, schema: AppRequestSchema },
      { name: ActivityLog.name, schema: ActivityLogSchema },
      { name: InventoryMovement.name, schema: InventoryMovementSchema },
    ]),
  ],
  controllers: [ManagementOverviewController],
  providers: [ManagementOverviewService],
})
export class ManagementOverviewModule {}
