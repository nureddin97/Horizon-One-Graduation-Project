import { User } from '../interfaces/user.interface';

export type AccessLevel = 'noAccess' | 'viewer' | 'editor';

export type ModuleKey =
  | 'customers'
  | 'quotations'
  | 'orders'
  | 'shipments'
  | 'returns'
  | 'items'
  | 'stockLocations'
  | 'stockTransfers'
  | 'productionJobs'
  | 'tasks'
  | 'purchaseOrders'
  | 'suppliers'
  | 'financialRecords'
  | 'reports'
  | 'stockHistory'
  | 'users'
  | 'companySettings'
  | 'activity';

export interface ModuleDefinition {
  key: ModuleKey;
  label: string;
  group: 'Sales' | 'Inventory' | 'Production' | 'Purchasing' | 'Management' | 'Company';
}

export const MODULE_DEFINITIONS: ModuleDefinition[] = [
  { key: 'customers', label: 'Customers', group: 'Sales' },
  { key: 'quotations', label: 'Quotations', group: 'Sales' },
  { key: 'orders', label: 'Orders', group: 'Sales' },
  { key: 'shipments', label: 'Shipments', group: 'Sales' },
  { key: 'returns', label: 'Returns', group: 'Sales' },
  { key: 'items', label: 'Items', group: 'Inventory' },
  { key: 'stockLocations', label: 'Stock locations', group: 'Inventory' },
  { key: 'stockTransfers', label: 'Stock transfers', group: 'Inventory' },
  { key: 'stockHistory', label: 'Stock history', group: 'Inventory' },
  { key: 'productionJobs', label: 'Production jobs', group: 'Production' },
  { key: 'tasks', label: 'Tasks', group: 'Production' },
  { key: 'purchaseOrders', label: 'Purchase orders', group: 'Purchasing' },
  { key: 'suppliers', label: 'Suppliers', group: 'Purchasing' },
  { key: 'reports', label: 'Reports', group: 'Management' },
  { key: 'financialRecords', label: 'Financial records', group: 'Management' },
  { key: 'activity', label: 'Activity', group: 'Management' },
  { key: 'users', label: 'Users', group: 'Company' },
  { key: 'companySettings', label: 'Company settings', group: 'Company' },
];

export const ACCESS_LEVEL_LABELS: Record<AccessLevel, string> = {
  noAccess: 'No Access',
  viewer: 'Viewer',
  editor: 'Editor',
};

const MODULE_KEYS = MODULE_DEFINITIONS.map((module) => module.key);

const editorAll = Object.fromEntries(
  MODULE_KEYS.map((moduleKey) => [moduleKey, 'editor']),
) as Record<ModuleKey, AccessLevel>;

export const ROLE_DEFAULT_ACCESS: Record<string, Record<ModuleKey, AccessLevel>> = {
  Admin: editorAll,
  Manager: {
    customers: 'editor',
    quotations: 'editor',
    orders: 'editor',
    shipments: 'editor',
    returns: 'editor',
    items: 'editor',
    stockLocations: 'editor',
    stockTransfers: 'editor',
    productionJobs: 'editor',
    tasks: 'editor',
    purchaseOrders: 'editor',
    suppliers: 'editor',
    financialRecords: 'editor',
    reports: 'viewer',
    stockHistory: 'viewer',
    users: 'noAccess',
    companySettings: 'viewer',
    activity: 'viewer',
  },
  Sales: {
    customers: 'editor',
    quotations: 'editor',
    orders: 'editor',
    shipments: 'viewer',
    returns: 'editor',
    items: 'viewer',
    stockLocations: 'noAccess',
    stockTransfers: 'noAccess',
    productionJobs: 'viewer',
    tasks: 'editor',
    purchaseOrders: 'noAccess',
    suppliers: 'noAccess',
    financialRecords: 'noAccess',
    reports: 'viewer',
    stockHistory: 'noAccess',
    users: 'noAccess',
    companySettings: 'noAccess',
    activity: 'noAccess',
  },
  Worker: {
    customers: 'noAccess',
    quotations: 'noAccess',
    orders: 'viewer',
    shipments: 'editor',
    returns: 'editor',
    items: 'editor',
    stockLocations: 'noAccess',
    stockTransfers: 'editor',
    productionJobs: 'editor',
    tasks: 'editor',
    purchaseOrders: 'editor',
    suppliers: 'viewer',
    financialRecords: 'noAccess',
    reports: 'noAccess',
    stockHistory: 'noAccess',
    users: 'noAccess',
    companySettings: 'noAccess',
    activity: 'noAccess',
  },
};

export function isModuleKey(value: string): value is ModuleKey {
  return MODULE_KEYS.includes(value as ModuleKey);
}

export function getRoleDefaultAccess(role: string, moduleKey: ModuleKey): AccessLevel {
  return ROLE_DEFAULT_ACCESS[role]?.[moduleKey] ?? 'noAccess';
}

export function getModuleAccess(user: User | null | undefined, moduleKey: ModuleKey): AccessLevel {
  if (!user) {
    return 'noAccess';
  }

  if (user.isOwner || user.role === 'Admin') {
    return 'editor';
  }

  const custom = (user.accessibility ?? []).find((entry) => entry.moduleKey === moduleKey);

  if (custom?.accessLevel) {
    return custom.accessLevel;
  }

  return getRoleDefaultAccess(user.role, moduleKey);
}

export function canViewModule(user: User | null | undefined, moduleKey: ModuleKey): boolean {
  return getModuleAccess(user, moduleKey) !== 'noAccess';
}

export function canEditModule(user: User | null | undefined, moduleKey: ModuleKey): boolean {
  return getModuleAccess(user, moduleKey) === 'editor';
}
