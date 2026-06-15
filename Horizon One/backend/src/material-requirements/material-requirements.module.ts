import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Product, ProductSchema } from '../products/schemas/product.schema';
import { MaterialRequirementsController } from './material-requirements.controller';
import { MaterialRequirementsService } from './material-requirements.service';
import {
  MaterialRequirement,
  MaterialRequirementSchema,
} from './schemas/material-requirement.schema';
import { PurchaseOrdersModule } from '../purchase-orders/purchase-orders.module';
import { SupplierMaterialLinksModule } from '../supplier-material-links/supplier-material-links.module';
import { CountersModule } from '../counters/counters.module';
import { StockLocationsModule } from '../stock-locations/stock-locations.module';

@Module({
  imports: [
    PurchaseOrdersModule,
    SupplierMaterialLinksModule,
    CountersModule,
    StockLocationsModule,
    MongooseModule.forFeature([
      { name: MaterialRequirement.name, schema: MaterialRequirementSchema },
      { name: Product.name, schema: ProductSchema },
    ]),
  ],
  controllers: [MaterialRequirementsController],
  providers: [MaterialRequirementsService],
  exports: [MaterialRequirementsService],
})
export class MaterialRequirementsModule {}
