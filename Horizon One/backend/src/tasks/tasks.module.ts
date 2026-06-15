import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';
import { Task, TaskSchema } from './schemas/task.schema';
import { Order, OrderSchema } from '../orders/schemas/order.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import {
  ProductionJob,
  ProductionJobSchema,
} from '../production-jobs/schemas/production-job.schema';
import { Shipment, ShipmentSchema } from '../shipments/schemas/shipment.schema';
import { Product, ProductSchema } from '../products/schemas/product.schema';
import {
  StockLocation,
  StockLocationSchema,
} from '../stock-locations/schemas/stock-location.schema';
import { NotificationsModule } from '../notifications/notifications.module';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { CountersModule } from '../counters/counters.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Task.name, schema: TaskSchema },
      { name: Order.name, schema: OrderSchema },
      { name: User.name, schema: UserSchema },
      { name: ProductionJob.name, schema: ProductionJobSchema },
      { name: Shipment.name, schema: ShipmentSchema },
      { name: Product.name, schema: ProductSchema },
      { name: StockLocation.name, schema: StockLocationSchema },
    ]),
    NotificationsModule,
    ActivityLogModule,
    CountersModule,
  ],
  controllers: [TasksController],
  providers: [TasksService],
  exports: [TasksService],
})
export class TasksModule {}
