export interface User {
  id: number;
  companyId?: number;
  name: string;
  email: string;
  role: string;
  isOwner?: boolean;
  status: string;
  assignedLocationIds?: number[];
  assignedLocations?: Array<{
    id: number;
    name: string;
  }>;
  accessibility?: Array<{
    moduleKey: string;
    accessLevel: 'noAccess' | 'viewer' | 'editor';
  }>;
  company?: Company;
}

export interface Company {
  id: number;
  name: string;
  slug: string;
  baseCurrency?: string;
  status: string;
  subscriptionPlan: string;
  subscriptionStatus: string;
  trialEndsAt?: string | null;
  subscriptionEndsAt?: string | null;
  createdAt?: string;
  createdByUserId?: number | null;
  settings?: Record<string, unknown>;
}

export interface CustomerLabelSetting {
  label: string;
  color: string;
  usageCount?: number;
  legacy?: boolean;
}

export interface LocationLabelSetting {
  id: number;
  companyId: number;
  label: string;
  color: string;
  createdAt?: string;
  updatedAt?: string;
  usageCount?: number;
  legacy?: boolean;
}

export interface UserPayload {
  name: string;
  email: string;
  role: string;
  status: string;
  password?: string;
  assignedLocationIds?: number[];
  accessibility?: Array<{
    moduleKey: string;
    accessLevel: 'noAccess' | 'viewer' | 'editor';
  }>;
}
