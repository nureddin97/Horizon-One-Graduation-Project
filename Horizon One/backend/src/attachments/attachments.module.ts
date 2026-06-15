import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { EntityAccessService } from '../collaboration/entity-access.service';
import { CountersModule } from '../counters/counters.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { Order, OrderSchema } from '../orders/schemas/order.schema';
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
  Quotation,
  QuotationSchema,
} from '../quotations/schemas/quotation.schema';
import {
  CustomerReturn,
  CustomerReturnSchema,
} from '../returns/schemas/return.schema';
import {
  AppRequest,
  AppRequestSchema,
} from '../requests/schemas/request.schema';
import { Shipment, ShipmentSchema } from '../shipments/schemas/shipment.schema';
import { Supplier, SupplierSchema } from '../suppliers/schemas/supplier.schema';
import { Task, TaskSchema } from '../tasks/schemas/task.schema';
import { AttachmentsController } from './attachments.controller';
import { AttachmentsService } from './attachments.service';
import { Attachment, AttachmentSchema } from './schemas/attachment.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Attachment.name, schema: AttachmentSchema },
      { name: Order.name, schema: OrderSchema },
      { name: ProductionJob.name, schema: ProductionJobSchema },
      { name: Task.name, schema: TaskSchema },
      { name: Product.name, schema: ProductSchema },
      { name: Supplier.name, schema: SupplierSchema },
      { name: PurchaseOrder.name, schema: PurchaseOrderSchema },
      { name: Quotation.name, schema: QuotationSchema },
      { name: CustomerReturn.name, schema: CustomerReturnSchema },
      { name: AppRequest.name, schema: AppRequestSchema },
      { name: Shipment.name, schema: ShipmentSchema },
    ]),
    CountersModule,
    NotificationsModule,
    ActivityLogModule,
  ],
  controllers: [AttachmentsController],
  providers: [AttachmentsService, EntityAccessService],
  exports: [AttachmentsService],
})
export class AttachmentsModule {}
