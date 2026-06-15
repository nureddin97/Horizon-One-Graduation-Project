import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ActivityLog } from '../activity-log/schemas/activity-log.schema';
import { Customer } from '../customers/schemas/customer.schema';
import { InventoryMovement } from '../inventory-movements/schemas/inventory-movement.schema';
import { MaterialRequirement } from '../material-requirements/schemas/material-requirement.schema';
import { MaterialStockMovement } from '../material-stock-movements/schemas/material-stock-movement.schema';
import { Notification } from '../notifications/schemas/notification.schema';
import { Order } from '../orders/schemas/order.schema';
import { ProductStockMovement } from '../product-stock-movements/schemas/product-stock-movement.schema';
import { Product } from '../products/schemas/product.schema';
import { ProductionJob } from '../production-jobs/schemas/production-job.schema';
import { PurchaseOrder } from '../purchase-orders/schemas/purchase-order.schema';
import { AppRequest } from '../requests/schemas/request.schema';
import { SupplierMaterialLink } from '../supplier-material-links/schemas/supplier-material-link.schema';
import { Supplier } from '../suppliers/schemas/supplier.schema';
import { Task } from '../tasks/schemas/task.schema';
import { User } from '../users/schemas/user.schema';
import { DEFAULT_COMPANY_ID } from './company.constants';

@Injectable()
export class CompanyDataMigrationService implements OnModuleInit {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(Customer.name) private readonly customerModel: Model<Customer>,
    @InjectModel(Product.name) private readonly productModel: Model<Product>,
    @InjectModel(Order.name) private readonly orderModel: Model<Order>,
    @InjectModel(ProductionJob.name)
    private readonly productionJobModel: Model<ProductionJob>,
    @InjectModel(Task.name) private readonly taskModel: Model<Task>,
    @InjectModel(Supplier.name) private readonly supplierModel: Model<Supplier>,
    @InjectModel(SupplierMaterialLink.name)
    private readonly supplierMaterialLinkModel: Model<SupplierMaterialLink>,
    @InjectModel(PurchaseOrder.name)
    private readonly purchaseOrderModel: Model<PurchaseOrder>,
    @InjectModel(MaterialRequirement.name)
    private readonly materialRequirementModel: Model<MaterialRequirement>,
    @InjectModel(InventoryMovement.name)
    private readonly inventoryMovementModel: Model<InventoryMovement>,
    @InjectModel(MaterialStockMovement.name)
    private readonly materialStockMovementModel: Model<MaterialStockMovement>,
    @InjectModel(ProductStockMovement.name)
    private readonly productStockMovementModel: Model<ProductStockMovement>,
    @InjectModel(Notification.name)
    private readonly notificationModel: Model<Notification>,
    @InjectModel(AppRequest.name)
    private readonly requestModel: Model<AppRequest>,
    @InjectModel(ActivityLog.name)
    private readonly activityLogModel: Model<ActivityLog>,
  ) {}

  async onModuleInit() {
    await Promise.all([
      this.assignDefaultCompany(this.userModel),
      this.assignDefaultCompany(this.customerModel),
      this.assignDefaultCompany(this.productModel),
      this.assignDefaultCompany(this.orderModel),
      this.assignDefaultCompany(this.productionJobModel),
      this.assignDefaultCompany(this.taskModel),
      this.assignDefaultCompany(this.supplierModel),
      this.assignDefaultCompany(this.supplierMaterialLinkModel),
      this.assignDefaultCompany(this.purchaseOrderModel),
      this.assignDefaultCompany(this.materialRequirementModel),
      this.assignDefaultCompany(this.inventoryMovementModel),
      this.assignDefaultCompany(this.materialStockMovementModel),
      this.assignDefaultCompany(this.productStockMovementModel),
      this.assignDefaultCompany(this.notificationModel),
      this.assignDefaultCompany(this.requestModel),
      this.assignDefaultCompany(this.activityLogModel),
    ]);
  }

  private assignDefaultCompany(model: Model<any>) {
    return model.updateMany(
      {
        $or: [
          { companyId: { $exists: false } },
          { companyId: null },
          { companyId: { $lte: 0 } },
        ],
      },
      { $set: { companyId: DEFAULT_COMPANY_ID } },
    );
  }
}
