import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProductionJobsController } from './production-jobs.controller';
import { ProductionJobsService } from './production-jobs.service';
import {
  ProductionJob,
  ProductionJobSchema,
} from './schemas/production-job.schema';
import { Order, OrderSchema } from '../orders/schemas/order.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import { Task, TaskSchema } from '../tasks/schemas/task.schema';
import { Product, ProductSchema } from '../products/schemas/product.schema';
import { NotificationsModule } from '../notifications/notifications.module';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { MaterialRequirementsModule } from '../material-requirements/material-requirements.module';
import { MaterialStockMovementsModule } from '../material-stock-movements/material-stock-movements.module';
import { ProductStockMovementsModule } from '../product-stock-movements/product-stock-movements.module';
import { InventoryMovementsModule } from '../inventory-movements/inventory-movements.module';
import { CountersModule } from '../counters/counters.module';
import { StockLocationsModule } from '../stock-locations/stock-locations.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ProductionJob.name, schema: ProductionJobSchema },
      { name: Order.name, schema: OrderSchema },
      { name: User.name, schema: UserSchema },
      { name: Task.name, schema: TaskSchema },
      { name: Product.name, schema: ProductSchema },
    ]),
    NotificationsModule,
    ActivityLogModule,
    MaterialRequirementsModule,
    MaterialStockMovementsModule,
    ProductStockMovementsModule,
    InventoryMovementsModule,
    CountersModule,
    StockLocationsModule,
  ],
  controllers: [ProductionJobsController],
  providers: [ProductionJobsService],
  exports: [ProductionJobsService],
})
export class ProductionJobsModule {}
