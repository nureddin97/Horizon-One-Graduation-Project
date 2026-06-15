import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RequestsController } from './requests.controller';
import { RequestsService } from './requests.service';
import { AppRequest, AppRequestSchema } from './schemas/request.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import { Task, TaskSchema } from '../tasks/schemas/task.schema';
import { Order, OrderSchema } from '../orders/schemas/order.schema';
import {
  ProductionJob,
  ProductionJobSchema,
} from '../production-jobs/schemas/production-job.schema';
import { NotificationsModule } from '../notifications/notifications.module';
import { TasksModule } from '../tasks/tasks.module';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { OrdersModule } from '../orders/orders.module';
import { ProductionJobsModule } from '../production-jobs/production-jobs.module';
import { CountersModule } from '../counters/counters.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AppRequest.name, schema: AppRequestSchema },
      { name: User.name, schema: UserSchema },
      { name: Task.name, schema: TaskSchema },
      { name: Order.name, schema: OrderSchema },
      { name: ProductionJob.name, schema: ProductionJobSchema },
    ]),
    NotificationsModule,
    TasksModule,
    ActivityLogModule,
    OrdersModule,
    ProductionJobsModule,
    CountersModule,
  ],
  controllers: [RequestsController],
  providers: [RequestsService],
})
export class RequestsModule {}
