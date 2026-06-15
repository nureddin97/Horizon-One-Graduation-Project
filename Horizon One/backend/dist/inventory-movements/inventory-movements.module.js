"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryMovementsModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const product_schema_1 = require("../products/schemas/product.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const activity_log_module_1 = require("../activity-log/activity-log.module");
const notifications_module_1 = require("../notifications/notifications.module");
const inventory_movements_controller_1 = require("./inventory-movements.controller");
const inventory_movements_service_1 = require("./inventory-movements.service");
const inventory_movement_schema_1 = require("./schemas/inventory-movement.schema");
const counters_module_1 = require("../counters/counters.module");
const stock_locations_module_1 = require("../stock-locations/stock-locations.module");
let InventoryMovementsModule = class InventoryMovementsModule {
};
exports.InventoryMovementsModule = InventoryMovementsModule;
exports.InventoryMovementsModule = InventoryMovementsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: inventory_movement_schema_1.InventoryMovement.name, schema: inventory_movement_schema_1.InventoryMovementSchema },
                { name: product_schema_1.Product.name, schema: product_schema_1.ProductSchema },
                { name: user_schema_1.User.name, schema: user_schema_1.UserSchema },
            ]),
            activity_log_module_1.ActivityLogModule,
            notifications_module_1.NotificationsModule,
            counters_module_1.CountersModule,
            stock_locations_module_1.StockLocationsModule,
        ],
        controllers: [inventory_movements_controller_1.InventoryMovementsController],
        providers: [inventory_movements_service_1.InventoryMovementsService],
        exports: [inventory_movements_service_1.InventoryMovementsService],
    })
], InventoryMovementsModule);
//# sourceMappingURL=inventory-movements.module.js.map