import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { Order, OrderSchema } from './schemas/order.schema';
import { Product, ProductSchema } from '../products/schemas/product.schema';
import { Customer, CustomerSchema } from '../customers/schemas/customer.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import {
  ProductionJob,
  ProductionJobSchema,
} from '../production-jobs/schemas/production-job.schema';
import { Task, TaskSchema } from '../tasks/schemas/task.schema';
import { NotificationsModule } from '../notifications/notifications.module';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { InventoryMovementsModule } from '../inventory-movements/inventory-movements.module';
import { CountersModule } from '../counters/counters.module';
import { StockLocationsModule } from '../stock-locations/stock-locations.module';
import { ExchangeRatesModule } from '../exchange-rates/exchange-rates.module';
import { FinancialRecordsModule } from '../financial-records/financial-records.module';
import { ProductionJobsModule } from '../production-jobs/production-jobs.module';
import { Shipment, ShipmentSchema } from '../shipments/schemas/shipment.schema';
import {
  CustomerReturn,
  CustomerReturnSchema,
} from '../returns/schemas/return.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Order.name, schema: OrderSchema },
      { name: Product.name, schema: ProductSchema },
      { name: Customer.name, schema: CustomerSchema },
      { name: User.name, schema: UserSchema },
      { name: ProductionJob.name, schema: ProductionJobSchema },
      { name: Task.name, schema: TaskSchema },
      { name: Shipment.name, schema: ShipmentSchema },
      { name: CustomerReturn.name, schema: CustomerReturnSchema },
    ]),
    NotificationsModule,
    ActivityLogModule,
    InventoryMovementsModule,
    CountersModule,
    StockLocationsModule,
    ExchangeRatesModule,
    FinancialRecordsModule,
    ProductionJobsModule,
  ],
  controllers: [OrdersController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
