import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { CountersModule } from '../counters/counters.module';
import { ExchangeRatesModule } from '../exchange-rates/exchange-rates.module';
import { FinancialRecordsController } from './financial-records.controller';
import { FinancialRecordsService } from './financial-records.service';
import {
  FinancialRecord,
  FinancialRecordSchema,
} from './schemas/financial-record.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: FinancialRecord.name, schema: FinancialRecordSchema },
    ]),
    CountersModule,
    ExchangeRatesModule,
    ActivityLogModule,
  ],
  controllers: [FinancialRecordsController],
  providers: [FinancialRecordsService],
  exports: [FinancialRecordsService],
})
export class FinancialRecordsModule {}
