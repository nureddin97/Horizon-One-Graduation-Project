import { Order } from './schemas/order.schema';
import { User } from '../users/schemas/user.schema';
export declare function canAccessOrderByLocation(user: Pick<User, 'id' | 'role' | 'assignedLocationIds'>, order: Pick<Order, 'createdByUserId' | 'fulfillmentLocationId'>): boolean;
export declare function filterAccessibleOrdersForUser<T extends Pick<Order, 'createdByUserId' | 'fulfillmentLocationId'>>(user: Pick<User, 'id' | 'role' | 'assignedLocationIds'>, orders: T[]): T[];
