"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FinancialRecordsModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const activity_log_module_1 = require("../activity-log/activity-log.module");
const counters_module_1 = require("../counters/counters.module");
const exchange_rates_module_1 = require("../exchange-rates/exchange-rates.module");
const financial_records_controller_1 = require("./financial-records.controller");
const financial_records_service_1 = require("./financial-records.service");
const financial_record_schema_1 = require("./schemas/financial-record.schema");
let FinancialRecordsModule = class FinancialRecordsModule {
};
exports.FinancialRecordsModule = FinancialRecordsModule;
exports.FinancialRecordsModule = FinancialRecordsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: financial_record_schema_1.FinancialRecord.name, schema: financial_record_schema_1.FinancialRecordSchema },
            ]),
            counters_module_1.CountersModule,
            exchange_rates_module_1.ExchangeRatesModule,
            activity_log_module_1.ActivityLogModule,
        ],
        controllers: [financial_records_controller_1.FinancialRecordsController],
        providers: [financial_records_service_1.FinancialRecordsService],
        exports: [financial_records_service_1.FinancialRecordsService],
    })
], FinancialRecordsModule);
//# sourceMappingURL=financial-records.module.js.map