import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { User } from '../users/schemas/user.schema';
export declare class CustomersController {
    private readonly customersService;
    constructor(customersService: CustomersService);
    findAll(currentUser: User): Promise<(import("./schemas/customer.schema").Customer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    findLookup(currentUser: User): Promise<(import("./schemas/customer.schema").Customer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    create(currentUser: User, createCustomerDto: CreateCustomerDto): Promise<import("mongoose").Document<unknown, {}, import("./schemas/customer.schema").Customer, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/customer.schema").Customer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    update(id: number, currentUser: User, updateCustomerDto: CreateCustomerDto): Promise<import("mongoose").Document<unknown, {}, import("./schemas/customer.schema").Customer, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/customer.schema").Customer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    remove(id: number, currentUser: User): Promise<{
        message: string;
    }>;
}
