import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { Product, ProductSchema } from '../products/schemas/product.schema';
import { Supplier, SupplierSchema } from '../suppliers/schemas/supplier.schema';
import {
  SupplierMaterialLink,
  SupplierMaterialLinkSchema,
} from './schemas/supplier-material-link.schema';
import { SupplierMaterialLinksController } from './supplier-material-links.controller';
import { SupplierMaterialLinksService } from './supplier-material-links.service';
import { CountersModule } from '../counters/counters.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: SupplierMaterialLink.name, schema: SupplierMaterialLinkSchema },
      { name: Supplier.name, schema: SupplierSchema },
      { name: Product.name, schema: ProductSchema },
    ]),
    ActivityLogModule,
    CountersModule,
  ],
  controllers: [SupplierMaterialLinksController],
  providers: [SupplierMaterialLinksService],
  exports: [SupplierMaterialLinksService],
})
export class SupplierMaterialLinksModule {}
