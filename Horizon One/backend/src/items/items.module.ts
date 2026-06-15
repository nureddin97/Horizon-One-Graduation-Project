import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ItemsController } from './items.controller';
import { ItemsService } from './items.service';
import { Product, ProductSchema } from '../products/schemas/product.schema';
import { Order, OrderSchema } from '../orders/schemas/order.schema';
import {
  MaterialRequirement,
  MaterialRequirementSchema,
} from '../material-requirements/schemas/material-requirement.schema';
import { InventoryMovementsModule } from '../inventory-movements/inventory-movements.module';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { PurchaseOrdersModule } from '../purchase-orders/purchase-orders.module';
import { SupplierMaterialLinksModule } from '../supplier-material-links/supplier-material-links.module';
import { CountersModule } from '../counters/counters.module';
import { PriceHistoryModule } from '../price-history/price-history.module';
import { StockLocationsModule } from '../stock-locations/stock-locations.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Product.name, schema: ProductSchema },
      { name: Order.name, schema: OrderSchema },
      { name: MaterialRequirement.name, schema: MaterialRequirementSchema },
    ]),
    InventoryMovementsModule,
    ActivityLogModule,
    PurchaseOrdersModule,
    SupplierMaterialLinksModule,
    CountersModule,
    PriceHistoryModule,
    StockLocationsModule,
  ],
  controllers: [ItemsController],
  providers: [ItemsService],
})
export class ItemsModule {}
