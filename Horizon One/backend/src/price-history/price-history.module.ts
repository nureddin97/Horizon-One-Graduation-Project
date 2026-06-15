import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CountersModule } from '../counters/counters.module';
import {
  PriceHistory,
  PriceHistorySchema,
} from './schemas/price-history.schema';
import { PriceHistoryService } from './price-history.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PriceHistory.name, schema: PriceHistorySchema },
    ]),
    CountersModule,
  ],
  providers: [PriceHistoryService],
  exports: [PriceHistoryService, MongooseModule],
})
export class PriceHistoryModule {}
