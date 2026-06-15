"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MaterialStockMovementsModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const product_schema_1 = require("../products/schemas/product.schema");
const inventory_movements_module_1 = require("../inventory-movements/inventory-movements.module");
const material_stock_movements_service_1 = require("./material-stock-movements.service");
const material_stock_movement_schema_1 = require("./schemas/material-stock-movement.schema");
const counters_module_1 = require("../counters/counters.module");
const stock_locations_module_1 = require("../stock-locations/stock-locations.module");
let MaterialStockMovementsModule = class MaterialStockMovementsModule {
};
exports.MaterialStockMovementsModule = MaterialStockMovementsModule;
exports.MaterialStockMovementsModule = MaterialStockMovementsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: material_stock_movement_schema_1.MaterialStockMovement.name, schema: material_stock_movement_schema_1.MaterialStockMovementSchema },
                { name: product_schema_1.Product.name, schema: product_schema_1.ProductSchema },
            ]),
            inventory_movements_module_1.InventoryMovementsModule,
            counters_module_1.CountersModule,
            stock_locations_module_1.StockLocationsModule,
        ],
        providers: [material_stock_movements_service_1.MaterialStockMovementsService],
        exports: [material_stock_movements_service_1.MaterialStockMovementsService],
    })
], MaterialStockMovementsModule);
//# sourceMappingURL=material-stock-movements.module.js.map