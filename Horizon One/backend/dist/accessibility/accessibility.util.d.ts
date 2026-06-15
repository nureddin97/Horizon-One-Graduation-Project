import { User } from '../users/schemas/user.schema';
export type AccessLevel = 'noAccess' | 'viewer' | 'editor';
export type ModuleKey = 'customers' | 'quotations' | 'orders' | 'shipments' | 'returns' | 'items' | 'stockLocations' | 'stockTransfers' | 'productionJobs' | 'tasks' | 'purchaseOrders' | 'suppliers' | 'financialRecords' | 'reports' | 'stockHistory' | 'users' | 'companySettings' | 'activity';
export declare const MODULE_KEYS: ModuleKey[];
export declare const ROLE_DEFAULT_ACCESS: Record<string, Record<ModuleKey, AccessLevel>>;
export declare function normalizeAccessLevel(value?: string | null): AccessLevel;
export declare function getRoleDefaultAccess(role: string, moduleKey: ModuleKey): AccessLevel;
export declare function getModuleAccess(user: User, moduleKey: ModuleKey): AccessLevel;
export declare function canViewModule(user: User, moduleKey: ModuleKey): boolean;
export declare function canEditModule(user: User, moduleKey: ModuleKey): boolean;
export declare function assertCanViewModule(user: User, moduleKey: ModuleKey): void;
export declare function assertCanEditModule(user: User, moduleKey: ModuleKey): void;
export declare function resolveAccessibility(user: User): Array<{
    moduleKey: ModuleKey;
    accessLevel: AccessLevel;
}>;
