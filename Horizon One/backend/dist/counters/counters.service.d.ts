import { Model } from 'mongoose';
import { CounterDocument } from './schemas/counter.schema';
export declare class CountersService {
    private readonly counterModel;
    constructor(counterModel: Model<CounterDocument>);
    next(name: string, minimumExistingId?: number): Promise<number>;
}
