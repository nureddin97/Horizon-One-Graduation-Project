import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { AttachmentsModule } from '../attachments/attachments.module';
import { CountersModule } from '../counters/counters.module';
import { InventoryMovementsModule } from '../inventory-movements/inventory-movements.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { Order, OrderSchema } from '../orders/schemas/order.schema';
import { Product, ProductSchema } from '../products/schemas/product.schema';
import { StockLocationsModule } from '../stock-locations/stock-locations.module';
import { ExchangeRatesModule } from '../exchange-rates/exchange-rates.module';
import { FinancialRecordsModule } from '../financial-records/financial-records.module';
import { User, UserSchema } from '../users/schemas/user.schema';
import { ReturnsController } from './returns.controller';
import { ReturnsService } from './returns.service';
import { CustomerReturn, CustomerReturnSchema } from './schemas/return.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CustomerReturn.name, schema: CustomerReturnSchema },
      { name: Order.name, schema: OrderSchema },
      { name: Product.name, schema: ProductSchema },
      { name: User.name, schema: UserSchema },
    ]),
    InventoryMovementsModule,
    StockLocationsModule,
    NotificationsModule,
    ActivityLogModule,
    AttachmentsModule,
    CountersModule,
    ExchangeRatesModule,
    FinancialRecordsModule,
  ],
  controllers: [ReturnsController],
  providers: [ReturnsService],
  exports: [ReturnsService],
})
export class ReturnsModule {}
