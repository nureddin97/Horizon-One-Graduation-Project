import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Counter, CounterDocument } from './schemas/counter.schema';

@Injectable()
export class CountersService {
  constructor(
    @InjectModel(Counter.name)
    private readonly counterModel: Model<CounterDocument>,
  ) {}

  async next(name: string, minimumExistingId = 0): Promise<number> {
    const normalizedMinimum = Math.max(0, Number(minimumExistingId) || 0);

    for (;;) {
      const counter = await this.counterModel
        .findOneAndUpdate(
          { name },
          { $inc: { seq: 1 } },
          { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
        )
        .lean();

      if (counter.seq > normalizedMinimum) {
        return counter.seq;
      }

      await this.counterModel.updateOne(
        { name, seq: { $lt: normalizedMinimum } },
        { $set: { seq: normalizedMinimum } },
      );
    }
  }
}
