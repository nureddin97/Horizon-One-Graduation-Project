"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SupplierMaterialLinksModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const activity_log_module_1 = require("../activity-log/activity-log.module");
const product_schema_1 = require("../products/schemas/product.schema");
const supplier_schema_1 = require("../suppliers/schemas/supplier.schema");
const supplier_material_link_schema_1 = require("./schemas/supplier-material-link.schema");
const supplier_material_links_controller_1 = require("./supplier-material-links.controller");
const supplier_material_links_service_1 = require("./supplier-material-links.service");
const counters_module_1 = require("../counters/counters.module");
let SupplierMaterialLinksModule = class SupplierMaterialLinksModule {
};
exports.SupplierMaterialLinksModule = SupplierMaterialLinksModule;
exports.SupplierMaterialLinksModule = SupplierMaterialLinksModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: supplier_material_link_schema_1.SupplierMaterialLink.name, schema: supplier_material_link_schema_1.SupplierMaterialLinkSchema },
                { name: supplier_schema_1.Supplier.name, schema: supplier_schema_1.SupplierSchema },
                { name: product_schema_1.Product.name, schema: product_schema_1.ProductSchema },
            ]),
            activity_log_module_1.ActivityLogModule,
            counters_module_1.CountersModule,
        ],
        controllers: [supplier_material_links_controller_1.SupplierMaterialLinksController],
        providers: [supplier_material_links_service_1.SupplierMaterialLinksService],
        exports: [supplier_material_links_service_1.SupplierMaterialLinksService],
    })
], SupplierMaterialLinksModule);
//# sourceMappingURL=supplier-material-links.module.js.map