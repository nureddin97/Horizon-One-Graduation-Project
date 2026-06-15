import { ForbiddenException } from '@nestjs/common';
import { User } from '../users/schemas/user.schema';

export function hasAllLocationAccess(user: Pick<User, 'role'>): boolean {
  return ['Admin', 'Manager'].includes(user.role);
}

export function getAssignedLocationIds(
  user: Pick<User, 'assignedLocationIds'>,
): number[] {
  return Array.from(
    new Set(
      (user.assignedLocationIds ?? [])
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0),
    ),
  );
}

export function canAccessLocation(
  user: Pick<User, 'role' | 'assignedLocationIds'>,
  locationId?: number | null,
): boolean {
  if (locationId == null || Number(locationId) <= 0) {
    return true;
  }

  if (hasAllLocationAccess(user)) {
    return true;
  }

  return getAssignedLocationIds(user).includes(Number(locationId));
}

export function assertCanAccessLocation(
  user: Pick<User, 'role' | 'assignedLocationIds'>,
  locationId?: number | null,
): void {
  if (!canAccessLocation(user, locationId)) {
    throw new ForbiddenException('You do not have access to this location.');
  }
}

export function filterRecordsByLocation<T>(
  user: Pick<User, 'role' | 'assignedLocationIds'>,
  records: T[],
  getLocationIds: (record: T) => Array<number | null | undefined>,
): T[] {
  if (hasAllLocationAccess(user)) {
    return records;
  }

  const assigned = new Set(getAssignedLocationIds(user));

  if (assigned.size === 0) {
    return [];
  }

  return records.filter((record) =>
    getLocationIds(record).some(
      (locationId) =>
        locationId != null &&
        Number(locationId) > 0 &&
        assigned.has(Number(locationId)),
    ),
  );
}
