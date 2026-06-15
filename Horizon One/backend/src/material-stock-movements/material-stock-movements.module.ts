import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Product, ProductSchema } from '../products/schemas/product.schema';
import { InventoryMovementsModule } from '../inventory-movements/inventory-movements.module';
import { MaterialStockMovementsService } from './material-stock-movements.service';
import {
  MaterialStockMovement,
  MaterialStockMovementSchema,
} from './schemas/material-stock-movement.schema';
import { CountersModule } from '../counters/counters.module';
import { StockLocationsModule } from '../stock-locations/stock-locations.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: MaterialStockMovement.name, schema: MaterialStockMovementSchema },
      { name: Product.name, schema: ProductSchema },
    ]),
    InventoryMovementsModule,
    CountersModule,
    StockLocationsModule,
  ],
  providers: [MaterialStockMovementsService],
  exports: [MaterialStockMovementsService],
})
export class MaterialStockMovementsModule {}
