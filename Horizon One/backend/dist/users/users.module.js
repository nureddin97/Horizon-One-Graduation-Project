"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UsersModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const users_controller_1 = require("./users.controller");
const users_service_1 = require("./users.service");
const user_schema_1 = require("./schemas/user.schema");
const password_service_1 = require("../auth/password.service");
const counters_module_1 = require("../counters/counters.module");
const stock_location_schema_1 = require("../stock-locations/schemas/stock-location.schema");
const company_schema_1 = require("../companies/schemas/company.schema");
let UsersModule = class UsersModule {
};
exports.UsersModule = UsersModule;
exports.UsersModule = UsersModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: user_schema_1.User.name, schema: user_schema_1.UserSchema },
                { name: stock_location_schema_1.StockLocation.name, schema: stock_location_schema_1.StockLocationSchema },
                { name: company_schema_1.Company.name, schema: company_schema_1.CompanySchema },
            ]),
            counters_module_1.CountersModule,
        ],
        controllers: [users_controller_1.UsersController],
        providers: [users_service_1.UsersService, password_service_1.PasswordService],
    })
], UsersModule);
//# sourceMappingURL=users.module.js.map