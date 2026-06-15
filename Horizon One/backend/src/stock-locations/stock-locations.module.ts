import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CountersModule } from '../counters/counters.module';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { Product, ProductSchema } from '../products/schemas/product.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import {
  InventoryMovement,
  InventoryMovementSchema,
} from '../inventory-movements/schemas/inventory-movement.schema';
import {
  StockBalance,
  StockBalanceSchema,
} from './schemas/stock-balance.schema';
import {
  StockLocation,
  StockLocationSchema,
} from './schemas/stock-location.schema';
import {
  StockTransfer,
  StockTransferSchema,
} from './schemas/stock-transfer.schema';
import { StockLocationsController } from './stock-locations.controller';
import { StockLocationsService } from './stock-locations.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: StockLocation.name, schema: StockLocationSchema },
      { name: StockBalance.name, schema: StockBalanceSchema },
      { name: StockTransfer.name, schema: StockTransferSchema },
      { name: Product.name, schema: ProductSchema },
      { name: User.name, schema: UserSchema },
      { name: InventoryMovement.name, schema: InventoryMovementSchema },
    ]),
    CountersModule,
    ActivityLogModule,
    NotificationsModule,
  ],
  controllers: [StockLocationsController],
  providers: [StockLocationsService],
  exports: [StockLocationsService, MongooseModule],
})
export class StockLocationsModule {}
