import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { AttachmentsModule } from '../attachments/attachments.module';
import { CountersModule } from '../counters/counters.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { Order, OrderSchema } from '../orders/schemas/order.schema';
import {
  ProductionJob,
  ProductionJobSchema,
} from '../production-jobs/schemas/production-job.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import { Shipment, ShipmentSchema } from './schemas/shipment.schema';
import { ShipmentsController } from './shipments.controller';
import { ShipmentsService } from './shipments.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Shipment.name, schema: ShipmentSchema },
      { name: Order.name, schema: OrderSchema },
      { name: ProductionJob.name, schema: ProductionJobSchema },
      { name: User.name, schema: UserSchema },
    ]),
    AttachmentsModule,
    CountersModule,
    ActivityLogModule,
    NotificationsModule,
  ],
  controllers: [ShipmentsController],
  providers: [ShipmentsService],
  exports: [ShipmentsService],
})
export class ShipmentsModule {}
