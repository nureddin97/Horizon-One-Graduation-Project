"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StockLocationsModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const counters_module_1 = require("../counters/counters.module");
const activity_log_module_1 = require("../activity-log/activity-log.module");
const notifications_module_1 = require("../notifications/notifications.module");
const product_schema_1 = require("../products/schemas/product.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const inventory_movement_schema_1 = require("../inventory-movements/schemas/inventory-movement.schema");
const stock_balance_schema_1 = require("./schemas/stock-balance.schema");
const stock_location_schema_1 = require("./schemas/stock-location.schema");
const stock_transfer_schema_1 = require("./schemas/stock-transfer.schema");
const stock_locations_controller_1 = require("./stock-locations.controller");
const stock_locations_service_1 = require("./stock-locations.service");
let StockLocationsModule = class StockLocationsModule {
};
exports.StockLocationsModule = StockLocationsModule;
exports.StockLocationsModule = StockLocationsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: stock_location_schema_1.StockLocation.name, schema: stock_location_schema_1.StockLocationSchema },
                { name: stock_balance_schema_1.StockBalance.name, schema: stock_balance_schema_1.StockBalanceSchema },
                { name: stock_transfer_schema_1.StockTransfer.name, schema: stock_transfer_schema_1.StockTransferSchema },
                { name: product_schema_1.Product.name, schema: product_schema_1.ProductSchema },
                { name: user_schema_1.User.name, schema: user_schema_1.UserSchema },
                { name: inventory_movement_schema_1.InventoryMovement.name, schema: inventory_movement_schema_1.InventoryMovementSchema },
            ]),
            counters_module_1.CountersModule,
            activity_log_module_1.ActivityLogModule,
            notifications_module_1.NotificationsModule,
        ],
        controllers: [stock_locations_controller_1.StockLocationsController],
        providers: [stock_locations_service_1.StockLocationsService],
        exports: [stock_locations_service_1.StockLocationsService, mongoose_1.MongooseModule],
    })
], StockLocationsModule);
//# sourceMappingURL=stock-locations.module.js.map