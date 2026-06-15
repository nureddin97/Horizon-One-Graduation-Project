import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ActivityLogController } from './activity-log.controller';
import { ActivityLogService } from './activity-log.service';
import { ActivityLog, ActivityLogSchema } from './schemas/activity-log.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import { Order, OrderSchema } from '../orders/schemas/order.schema';
import {
  ProductionJob,
  ProductionJobSchema,
} from '../production-jobs/schemas/production-job.schema';
import { Task, TaskSchema } from '../tasks/schemas/task.schema';
import {
  AppRequest,
  AppRequestSchema,
} from '../requests/schemas/request.schema';
import { Product, ProductSchema } from '../products/schemas/product.schema';
import { Supplier, SupplierSchema } from '../suppliers/schemas/supplier.schema';
import {
  PurchaseOrder,
  PurchaseOrderSchema,
} from '../purchase-orders/schemas/purchase-order.schema';
import {
  CustomerReturn,
  CustomerReturnSchema,
} from '../returns/schemas/return.schema';
import { Quotation, QuotationSchema } from '../quotations/schemas/quotation.schema';
import { Shipment, ShipmentSchema } from '../shipments/schemas/shipment.schema';
import {
  FinancialRecord,
  FinancialRecordSchema,
} from '../financial-records/schemas/financial-record.schema';
import { CountersModule } from '../counters/counters.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ActivityLog.name, schema: ActivityLogSchema },
      { name: User.name, schema: UserSchema },
      { name: Order.name, schema: OrderSchema },
      { name: ProductionJob.name, schema: ProductionJobSchema },
      { name: Task.name, schema: TaskSchema },
      { name: AppRequest.name, schema: AppRequestSchema },
      { name: Product.name, schema: ProductSchema },
      { name: Supplier.name, schema: SupplierSchema },
      { name: PurchaseOrder.name, schema: PurchaseOrderSchema },
      { name: CustomerReturn.name, schema: CustomerReturnSchema },
      { name: Quotation.name, schema: QuotationSchema },
      { name: Shipment.name, schema: ShipmentSchema },
      { name: FinancialRecord.name, schema: FinancialRecordSchema },
    ]),
    CountersModule,
  ],
  controllers: [ActivityLogController],
  providers: [ActivityLogService],
  exports: [ActivityLogService],
})
export class ActivityLogModule {}
