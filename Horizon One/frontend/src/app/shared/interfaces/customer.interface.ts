export type CustomerType = 'Individual' | 'Company';

export interface CustomerAddress {
  title: string;
  address: string;
  state: string;
  country: string;
  phone?: string;
  isDefault?: boolean;
  addressLine?: string;
  city?: string;
  stateProvince?: string;
  postalCode?: string;
  contactPerson?: string;
  contactPhone?: string;
  notes?: string;
}

export interface Customer {
  id: number;
  name: string;
  surname?: string;
  customerType?: CustomerType;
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
  priority?: string;
  preferredCurrency?: string;
  defaultPaymentTerms?: string;
  addresses?: CustomerAddress[];
  status: string;
  createdByUserId: number;
}

export type CustomerPayload = Omit<Customer, 'id'>;
