import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Product, ProductSchema } from '../products/schemas/product.schema';
import { InventoryMovementsModule } from '../inventory-movements/inventory-movements.module';
import { ProductStockMovementsService } from './product-stock-movements.service';
import {
  ProductStockMovement,
  ProductStockMovementSchema,
} from './schemas/product-stock-movement.schema';
import { CountersModule } from '../counters/counters.module';
import { StockLocationsModule } from '../stock-locations/stock-locations.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ProductStockMovement.name, schema: ProductStockMovementSchema },
      { name: Product.name, schema: ProductSchema },
    ]),
    InventoryMovementsModule,
    CountersModule,
    StockLocationsModule,
  ],
  providers: [ProductStockMovementsService],
  exports: [ProductStockMovementsService],
})
export class ProductStockMovementsModule {}
