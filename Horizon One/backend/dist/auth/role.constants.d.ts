export declare const ADMIN_ROLE = "Admin";
export declare const MANAGER_ROLE = "Manager";
export declare const WORKER_ROLE = "Worker";
export declare const SALES_ROLE = "Sales";
export declare const MANAGEMENT_ROLES: readonly ["Admin", "Manager"];
export declare const OPERATIONAL_ROLES: readonly ["Admin", "Manager", "Worker", "Sales"];
export declare const CUSTOMER_ITEM_ORDER_ROLES: readonly ["Admin", "Manager", "Sales"];
export declare function hasRole(role: string, allowedRoles: readonly string[]): boolean;
