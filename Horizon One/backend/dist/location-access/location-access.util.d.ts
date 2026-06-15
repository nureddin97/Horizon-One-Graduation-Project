import { User } from '../users/schemas/user.schema';
export declare function hasAllLocationAccess(user: Pick<User, 'role'>): boolean;
export declare function getAssignedLocationIds(user: Pick<User, 'assignedLocationIds'>): number[];
export declare function canAccessLocation(user: Pick<User, 'role' | 'assignedLocationIds'>, locationId?: number | null): boolean;
export declare function assertCanAccessLocation(user: Pick<User, 'role' | 'assignedLocationIds'>, locationId?: number | null): void;
export declare function filterRecordsByLocation<T>(user: Pick<User, 'role' | 'assignedLocationIds'>, records: T[], getLocationIds: (record: T) => Array<number | null | undefined>): T[];
