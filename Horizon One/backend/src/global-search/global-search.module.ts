import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Customer, CustomerSchema } from '../customers/schemas/customer.schema';
import { FinancialRecord, FinancialRecordSchema } from '../financial-records/schemas/financial-record.schema';
import { InventoryMovement, InventoryMovementSchema } from '../inventory-movements/schemas/inventory-movement.schema';
import { Order, OrderSchema } from '../orders/schemas/order.schema';
import { Product, ProductSchema } from '../products/schemas/product.schema';
import { ProductionJob, ProductionJobSchema } from '../production-jobs/schemas/production-job.schema';
import { PurchaseOrder, PurchaseOrderSchema } from '../purchase-orders/schemas/purchase-order.schema';
import { Quotation, QuotationSchema } from '../quotations/schemas/quotation.schema';
import { AppRequest, AppRequestSchema } from '../requests/schemas/request.schema';
import { CustomerReturn, CustomerReturnSchema } from '../returns/schemas/return.schema';
import { Shipment, ShipmentSchema } from '../shipments/schemas/shipment.schema';
import { StockLocation, StockLocationSchema } from '../stock-locations/schemas/stock-location.schema';
import { StockTransfer, StockTransferSchema } from '../stock-locations/schemas/stock-transfer.schema';
import { Supplier, SupplierSchema } from '../suppliers/schemas/supplier.schema';
import { Task, TaskSchema } from '../tasks/schemas/task.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import { GlobalSearchController } from './global-search.controller';
import { GlobalSearchService } from './global-search.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Customer.name, schema: CustomerSchema },
      { name: FinancialRecord.name, schema: FinancialRecordSchema },
      { name: InventoryMovement.name, schema: InventoryMovementSchema },
      { name: Order.name, schema: OrderSchema },
      { name: Product.name, schema: ProductSchema },
      { name: ProductionJob.name, schema: ProductionJobSchema },
      { name: PurchaseOrder.name, schema: PurchaseOrderSchema },
      { name: Quotation.name, schema: QuotationSchema },
      { name: AppRequest.name, schema: AppRequestSchema },
      { name: CustomerReturn.name, schema: CustomerReturnSchema },
      { name: Shipment.name, schema: ShipmentSchema },
      { name: StockLocation.name, schema: StockLocationSchema },
      { name: StockTransfer.name, schema: StockTransferSchema },
      { name: Supplier.name, schema: SupplierSchema },
      { name: Task.name, schema: TaskSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [GlobalSearchController],
  providers: [GlobalSearchService],
})
export class GlobalSearchModule {}
