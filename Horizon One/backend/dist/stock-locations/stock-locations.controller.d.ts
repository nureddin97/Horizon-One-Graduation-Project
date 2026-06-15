import { User } from '../users/schemas/user.schema';
import { CreateStockLocationDto } from './dto/create-stock-location.dto';
import { CreateStockTransferDto } from './dto/create-stock-transfer.dto';
import { ReverseStockTransferDto } from './dto/reverse-stock-transfer.dto';
import { StockLocationsService } from './stock-locations.service';
export declare class StockLocationsController {
    private readonly stockLocationsService;
    constructor(stockLocationsService: StockLocationsService);
    findAll(currentUser: User): Promise<import("./schemas/stock-location.schema").StockLocation[]>;
    findLookup(currentUser: User): Promise<Partial<import("./schemas/stock-location.schema").StockLocation>[]>;
    findAssignedLookup(currentUser: User): Promise<Partial<import("./schemas/stock-location.schema").StockLocation>[]>;
    create(createStockLocationDto: CreateStockLocationDto, currentUser: User): Promise<import("./schemas/stock-location.schema").StockLocation>;
    update(id: number, updateStockLocationDto: CreateStockLocationDto, currentUser: User): Promise<import("./schemas/stock-location.schema").StockLocation>;
    deactivate(id: number, currentUser: User): Promise<import("./schemas/stock-location.schema").StockLocation>;
    findTransfers(currentUser: User): Promise<import("./schemas/stock-transfer.schema").StockTransfer[]>;
    createTransfer(createStockTransferDto: CreateStockTransferDto, currentUser: User): Promise<import("./schemas/stock-transfer.schema").StockTransfer>;
    reverseTransfer(id: number, reverseStockTransferDto: ReverseStockTransferDto, currentUser: User): Promise<{
        message: string;
        transfer: import("./schemas/stock-transfer.schema").StockTransfer;
    }>;
}
