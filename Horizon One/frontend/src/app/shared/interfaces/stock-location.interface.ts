import { ItemType } from './item.interface';

export type StockLocationStatus = 'Active' | 'Inactive';

export interface StockLocation {
  id: number;
  companyId?: number;
  name: string;
  code?: string;
  country?: string;
  state?: string;
  address?: string;
  phone?: string;
  notes?: string;
  labels?: string[];
  isDefault: boolean;
  status: StockLocationStatus;
  createdByUserId?: number | null;
  createdAt?: string;
}

export interface StockLocationPayload {
  name: string;
  code?: string;
  country?: string;
  state?: string;
  address?: string;
  phone?: string;
  notes?: string;
  labels?: string[];
  isDefault?: boolean;
  status?: StockLocationStatus;
}

export interface StockTransfer {
  id: number;
  itemId: number;
  itemName: string;
  itemUnit: string;
  itemType?: ItemType;
  fromLocationId: number;
  fromLocationName: string;
  toLocationId: number;
  toLocationName: string;
  quantity: number;
  reason?: string;
  status?: 'Active' | 'Reversed';
  createdByUserId?: number | null;
  createdByName?: string | null;
  createdAt: string;
  reversedAt?: string | null;
  reversedByUserId?: number | null;
  reversedByName?: string | null;
  reversalReason?: string | null;
}

export interface StockTransferPayload {
  itemId: number;
  fromLocationId: number;
  toLocationId: number;
  quantity: number;
  reason?: string;
}

export interface ReverseStockTransferPayload {
  reason: string;
}
