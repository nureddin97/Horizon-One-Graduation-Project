import { User } from '../users/schemas/user.schema';
import { CompaniesService } from './companies.service';
import { UpdateCompanyDto } from './dto/update-company.dto';
import { CreateCustomerLabelDto, CreateLocationLabelDto } from './dto/customer-label.dto';
export declare class CompaniesController {
    private readonly companiesService;
    constructor(companiesService: CompaniesService);
    getCurrentCompany(currentUser: User): Promise<import("./schemas/company.schema").Company>;
    updateCurrentCompany(currentUser: User, updateCompanyDto: UpdateCompanyDto): Promise<import("./schemas/company.schema").Company>;
    getCustomerLabels(currentUser: User): Promise<{
        usageCount: number;
        legacy: boolean;
        label: string;
        color: string;
    }[]>;
    createCustomerLabel(currentUser: User, createCustomerLabelDto: CreateCustomerLabelDto): Promise<{
        usageCount: number;
        legacy: boolean;
        label: string;
        color: string;
    }[]>;
    deleteCustomerLabel(currentUser: User, label: string, removeFromCustomers?: string): Promise<{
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
    createLocationLabel(currentUser: User, createLocationLabelDto: CreateLocationLabelDto): Promise<{
        usageCount: number;
        legacy: boolean;
        id: number;
        companyId: number;
        label: string;
        color: string;
        createdAt: string;
        updatedAt: string;
    }[]>;
    deleteLocationLabel(currentUser: User, label: string, removeFromLocations?: string): Promise<{
        usageCount: number;
        legacy: boolean;
        id: number;
        companyId: number;
        label: string;
        color: string;
        createdAt: string;
        updatedAt: string;
    }[]>;
}
