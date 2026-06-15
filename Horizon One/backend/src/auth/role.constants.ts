export const ADMIN_ROLE = 'Admin';
export const MANAGER_ROLE = 'Manager';
export const WORKER_ROLE = 'Worker';
export const SALES_ROLE = 'Sales';

export const MANAGEMENT_ROLES = [ADMIN_ROLE, MANAGER_ROLE] as const;
export const OPERATIONAL_ROLES = [
  ADMIN_ROLE,
  MANAGER_ROLE,
  WORKER_ROLE,
  SALES_ROLE,
] as const;
export const CUSTOMER_ITEM_ORDER_ROLES = [
  ADMIN_ROLE,
  MANAGER_ROLE,
  SALES_ROLE,
] as const;

export function hasRole(
  role: string,
  allowedRoles: readonly string[],
): boolean {
  return allowedRoles.includes(role);
}
