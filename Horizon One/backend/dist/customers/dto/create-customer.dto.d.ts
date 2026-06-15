export declare class CustomerAddressDto {
    title: string;
    address?: string;
    state?: string;
    country: string;
    phone?: string;
    addressLine?: string;
    city?: string;
    stateProvince?: string;
    postalCode?: string;
    contactPerson?: string;
    contactPhone?: string;
    isDefault?: boolean;
    notes?: string;
}
export declare class CreateCustomerDto {
    name: string;
    surname?: string;
    customerType?: 'Individual' | 'Company';
    companyName?: string;
    taxNumber?: string;
    primaryContactName?: string;
    email: string;
    phone: string;
    secondaryPhone?: string;
    company: string;
    website?: string;
    notes?: string;
    labels?: string[];
    priority?: 'Normal' | 'Important' | 'VIP';
    preferredCurrency?: string;
    defaultPaymentTerms?: string;
    addresses?: CustomerAddressDto[];
    status: string;
    createdByUserId: number;
}
