import { OnModuleInit } from '@nestjs/common';
import { Model } from 'mongoose';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { Customer } from './schemas/customer.schema';
import { User } from '../users/schemas/user.schema';
import { CountersService } from '../counters/counters.service';
export declare class CustomersService implements OnModuleInit {
    private readonly customerModel;
    private readonly userModel;
    private readonly countersService;
    constructor(customerModel: Model<Customer>, userModel: Model<User>, countersService: CountersService);
    onModuleInit(): Promise<void>;
    private normalizeLabels;
    private normalizeAddresses;
    private buildCustomerWritePayload;
    private getCurrentUserOrThrow;
    private ensureCanAccessCustomers;
    private ensureCanWriteCustomers;
    private ensureCanModifyCustomer;
    findAll(currentUserIdHeader: string): Promise<(Customer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    findLookup(currentUserIdHeader: string): Promise<(Customer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    create(createCustomerDto: CreateCustomerDto, currentUserIdHeader: string): Promise<import("mongoose").Document<unknown, {}, Customer, {}, import("mongoose").DefaultSchemaOptions> & Customer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    update(id: number, updateCustomerDto: CreateCustomerDto, currentUserIdHeader: string): Promise<import("mongoose").Document<unknown, {}, Customer, {}, import("mongoose").DefaultSchemaOptions> & Customer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    remove(id: number, currentUserIdHeader: string): Promise<{
        message: string;
    }>;
}
