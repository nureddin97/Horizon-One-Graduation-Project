import { OnModuleInit } from '@nestjs/common';
import { Model } from 'mongoose';
import { CountersService } from '../counters/counters.service';
import { User } from '../users/schemas/user.schema';
import { Customer } from '../customers/schemas/customer.schema';
import { StockLocation } from '../stock-locations/schemas/stock-location.schema';
import { UpdateCompanyDto } from './dto/update-company.dto';
import { CreateCustomerLabelDto, CreateLocationLabelDto } from './dto/customer-label.dto';
import { Company } from './schemas/company.schema';
export declare class CompaniesService implements OnModuleInit {
    private readonly companyModel;
    private readonly customerModel;
    private readonly stockLocationModel;
    private readonly countersService;
    private readonly defaultCustomerLabelColor;
    private readonly defaultLocationLabelColor;
    constructor(companyModel: Model<Company>, customerModel: Model<Customer>, stockLocationModel: Model<StockLocation>, countersService: CountersService);
    onModuleInit(): Promise<void>;
    ensureDefaultCompany(): Promise<Company>;
    createForSignup(companyName: string): Promise<Company>;
    setCreatedByUser(companyId: number, userId: number): Promise<void>;
    getCurrentCompany(currentUser: Pick<User, 'companyId'>): Promise<Company>;
    updateCurrentCompany(currentUser: User, updateCompanyDto: UpdateCompanyDto): Promise<Company>;
    getCustomerLabels(currentUser: User): Promise<{
        usageCount: number;
        legacy: boolean;
        label: string;
        color: string;
    }[]>;
    createCustomerLabel(currentUser: User, dto: CreateCustomerLabelDto): Promise<{
        usageCount: number;
        legacy: boolean;
        label: string;
        color: string;
    }[]>;
    deleteCustomerLabel(currentUser: User, labelParam: string, removeFromCustomers: boolean): Promise<{
        usageCount: number;
        legacy: boolean;
        label: string;
        color: string;
    }[]>;
    getLocationLabels(currentUser: User): Promise<{
        usageCount: number;
        legacy: boolean;
        id: number;
        companyId: number;
        label: string;
        color: string;
        createdAt: string;
        updatedAt: string;
    }[]>;
    createLocationLabel(currentUser: User, dto: CreateLocationLabelDto): Promise<{
        usageCount: number;
        legacy: boolean;
        id: number;
        companyId: number;
        label: string;
        color: string;
        createdAt: string;
        updatedAt: string;
    }[]>;
    deleteLocationLabel(currentUser: User, labelParam: string, removeFromLocations: boolean): Promise<{
        usageCount: number;
        legacy: boolean;
        id: number;
        companyId: number;
        label: string;
        color: string;
        createdAt: string;
        updatedAt: string;
    }[]>;
    isCompanyUsable(company: Company): boolean;
    private slugify;
    private getConfiguredCustomerLabels;
    private normalizeColor;
    private getConfiguredLocationLabels;
    private normalizeLocationColor;
    private getNextLocationLabelId;
    private stableLabelId;
    private ensureCanReadCustomerLabels;
    private ensureCanManageCustomerLabels;
    private ensureCanReadLocationLabels;
    private ensureCanManageLocationLabels;
    private ensureCanManageCompanyLabels;
    private addDaysIso;
}
