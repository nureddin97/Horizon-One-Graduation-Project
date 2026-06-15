import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PurchaseOrdersController } from './purchase-orders.controller';
import { PurchaseOrdersService } from './purchase-orders.service';
import {
  PurchaseOrder,
  PurchaseOrderSchema,
} from './schemas/purchase-order.schema';
import { Supplier, SupplierSchema } from '../suppliers/schemas/supplier.schema';
import { Product, ProductSchema } from '../products/schemas/product.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import { NotificationsModule } from '../notifications/notifications.module';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { InventoryMovementsModule } from '../inventory-movements/inventory-movements.module';
import { PurchaseOrderPlanningService } from './purchase-order-planning.service';
import { SupplierMaterialLinksModule } from '../supplier-material-links/supplier-material-links.module';
import { CountersModule } from '../counters/counters.module';
import { StockLocationsModule } from '../stock-locations/stock-locations.module';
import {
  SupplierMaterialLink,
  SupplierMaterialLinkSchema,
} from '../supplier-material-links/schemas/supplier-material-link.schema';
import { ExchangeRatesModule } from '../exchange-rates/exchange-rates.module';
import { FinancialRecordsModule } from '../financial-records/financial-records.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PurchaseOrder.name, schema: PurchaseOrderSchema },
      { name: Supplier.name, schema: SupplierSchema },
      { name: Product.name, schema: ProductSchema },
      { name: User.name, schema: UserSchema },
      { name: SupplierMaterialLink.name, schema: SupplierMaterialLinkSchema },
    ]),
    NotificationsModule,
    ActivityLogModule,
    InventoryMovementsModule,
    SupplierMaterialLinksModule,
    CountersModule,
    StockLocationsModule,
    ExchangeRatesModule,
    FinancialRecordsModule,
  ],
  controllers: [PurchaseOrdersController],
  providers: [PurchaseOrdersService, PurchaseOrderPlanningService],
  exports: [PurchaseOrdersService, PurchaseOrderPlanningService],
})
export class PurchaseOrdersModule {}
