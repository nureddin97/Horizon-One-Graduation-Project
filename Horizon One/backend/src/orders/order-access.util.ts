import { Order } from './schemas/order.schema';
import { User } from '../users/schemas/user.schema';

export function canAccessOrderByLocation(
  user: Pick<User, 'id' | 'role' | 'assignedLocationIds'>,
  order: Pick<Order, 'createdByUserId' | 'fulfillmentLocationId'>,
): boolean {
  void user;
  void order;
  return true;
}

export function filterAccessibleOrdersForUser<T extends Pick<Order, 'createdByUserId' | 'fulfillmentLocationId'>>(
  user: Pick<User, 'id' | 'role' | 'assignedLocationIds'>,
  orders: T[],
): T[] {
  void user;
  return orders;
}
