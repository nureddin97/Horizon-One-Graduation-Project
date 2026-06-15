import { User } from '../users/schemas/user.schema';
import { CreateExchangeRateDto } from './dto/create-exchange-rate.dto';
import { ExchangeRatesService } from './exchange-rates.service';
export declare class ExchangeRatesController {
    private readonly exchangeRatesService;
    constructor(exchangeRatesService: ExchangeRatesService);
    findAll(currentUser: User): Promise<import("./schemas/exchange-rate.schema").ExchangeRate[]>;
    create(currentUser: User, createDto: CreateExchangeRateDto): Promise<import("./schemas/exchange-rate.schema").ExchangeRate>;
    remove(currentUser: User, id: number): Promise<{
        message: string;
    }>;
}
