import { ForbiddenException } from '@nestjs/common';
import { User } from '../users/schemas/user.schema';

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

export const MODULE_KEYS: ModuleKey[] = [
  'customers',
  'quotations',
  'orders',
  'shipments',
  'returns',
  'items',
  'stockLocations',
  'stockTransfers',
  'productionJobs',
  'tasks',
  'purchaseOrders',
  'suppliers',
  'financialRecords',
  'reports',
  'stockHistory',
  'users',
  'companySettings',
  'activity',
];

export const ROLE_DEFAULT_ACCESS: Record<string, Record<ModuleKey, AccessLevel>> = {
  Admin: Object.fromEntries(MODULE_KEYS.map((moduleKey) => [moduleKey, 'editor'])) as Record<
    ModuleKey,
    AccessLevel
  >,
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

export function normalizeAccessLevel(value?: string | null): AccessLevel {
  return value === 'viewer' || value === 'editor' || value === 'noAccess'
    ? value
    : 'noAccess';
}

export function getRoleDefaultAccess(role: string, moduleKey: ModuleKey): AccessLevel {
  return ROLE_DEFAULT_ACCESS[role]?.[moduleKey] ?? 'noAccess';
}

export function getModuleAccess(user: User, moduleKey: ModuleKey): AccessLevel {
  if (user.isOwner || user.role === 'Admin') {
    return 'editor';
  }

  const custom = (user.accessibility ?? []).find((entry) => entry.moduleKey === moduleKey);

  if (custom) {
    return normalizeAccessLevel(custom.accessLevel);
  }

  return getRoleDefaultAccess(user.role, moduleKey);
}

export function canViewModule(user: User, moduleKey: ModuleKey): boolean {
  return getModuleAccess(user, moduleKey) !== 'noAccess';
}

export function canEditModule(user: User, moduleKey: ModuleKey): boolean {
  return getModuleAccess(user, moduleKey) === 'editor';
}

export function assertCanViewModule(user: User, moduleKey: ModuleKey): void {
  if (!canViewModule(user, moduleKey)) {
    throw new ForbiddenException('You do not have access to this module.');
  }
}

export function assertCanEditModule(user: User, moduleKey: ModuleKey): void {
  assertCanViewModule(user, moduleKey);

  if (!canEditModule(user, moduleKey)) {
    throw new ForbiddenException('You can view this module but cannot perform this action.');
  }
}

export function resolveAccessibility(user: User): Array<{ moduleKey: ModuleKey; accessLevel: AccessLevel }> {
  return MODULE_KEYS.map((moduleKey) => ({
    moduleKey,
    accessLevel: getModuleAccess(user, moduleKey),
  }));
}
