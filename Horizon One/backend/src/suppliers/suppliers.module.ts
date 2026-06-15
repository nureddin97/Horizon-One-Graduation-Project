import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SuppliersController } from './suppliers.controller';
import { SuppliersService } from './suppliers.service';
import { Supplier, SupplierSchema } from './schemas/supplier.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import {
  PurchaseOrder,
  PurchaseOrderSchema,
} from '../purchase-orders/schemas/purchase-order.schema';
import { Product, ProductSchema } from '../products/schemas/product.schema';
import {
  SupplierMaterialLink,
  SupplierMaterialLinkSchema,
} from '../supplier-material-links/schemas/supplier-material-link.schema';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { CountersModule } from '../counters/counters.module';
import { ExchangeRatesModule } from '../exchange-rates/exchange-rates.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Supplier.name, schema: SupplierSchema },
      { name: User.name, schema: UserSchema },
      { name: PurchaseOrder.name, schema: PurchaseOrderSchema },
      { name: Product.name, schema: ProductSchema },
      { name: SupplierMaterialLink.name, schema: SupplierMaterialLinkSchema },
    ]),
    ActivityLogModule,
    CountersModule,
    ExchangeRatesModule,
  ],
  controllers: [SuppliersController],
  providers: [SuppliersService],
  exports: [SuppliersService],
})
export class SuppliersModule {}
