"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MaterialRequirementsModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const product_schema_1 = require("../products/schemas/product.schema");
const material_requirements_controller_1 = require("./material-requirements.controller");
const material_requirements_service_1 = require("./material-requirements.service");
const material_requirement_schema_1 = require("./schemas/material-requirement.schema");
const purchase_orders_module_1 = require("../purchase-orders/purchase-orders.module");
const supplier_material_links_module_1 = require("../supplier-material-links/supplier-material-links.module");
const counters_module_1 = require("../counters/counters.module");
const stock_locations_module_1 = require("../stock-locations/stock-locations.module");
let MaterialRequirementsModule = class MaterialRequirementsModule {
};
exports.MaterialRequirementsModule = MaterialRequirementsModule;
exports.MaterialRequirementsModule = MaterialRequirementsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            purchase_orders_module_1.PurchaseOrdersModule,
            supplier_material_links_module_1.SupplierMaterialLinksModule,
            counters_module_1.CountersModule,
            stock_locations_module_1.StockLocationsModule,
            mongoose_1.MongooseModule.forFeature([
                { name: material_requirement_schema_1.MaterialRequirement.name, schema: material_requirement_schema_1.MaterialRequirementSchema },
                { name: product_schema_1.Product.name, schema: product_schema_1.ProductSchema },
            ]),
        ],
        controllers: [material_requirements_controller_1.MaterialRequirementsController],
        providers: [material_requirements_service_1.MaterialRequirementsService],
        exports: [material_requirements_service_1.MaterialRequirementsService],
    })
], MaterialRequirementsModule);
//# sourceMappingURL=material-requirements.module.js.map