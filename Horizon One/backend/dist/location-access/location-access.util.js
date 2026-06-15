"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.hasAllLocationAccess = hasAllLocationAccess;
exports.getAssignedLocationIds = getAssignedLocationIds;
exports.canAccessLocation = canAccessLocation;
exports.assertCanAccessLocation = assertCanAccessLocation;
exports.filterRecordsByLocation = filterRecordsByLocation;
const common_1 = require("@nestjs/common");
function hasAllLocationAccess(user) {
    return ['Admin', 'Manager'].includes(user.role);
}
function getAssignedLocationIds(user) {
    return Array.from(new Set((user.assignedLocationIds ?? [])
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0)));
}
function canAccessLocation(user, locationId) {
    if (locationId == null || Number(locationId) <= 0) {
        return true;
    }
    if (hasAllLocationAccess(user)) {
        return true;
    }
    return getAssignedLocationIds(user).includes(Number(locationId));
}
function assertCanAccessLocation(user, locationId) {
    if (!canAccessLocation(user, locationId)) {
        throw new common_1.ForbiddenException('You do not have access to this location.');
    }
}
function filterRecordsByLocation(user, records, getLocationIds) {
    if (hasAllLocationAccess(user)) {
        return records;
    }
    const assigned = new Set(getAssignedLocationIds(user));
    if (assigned.size === 0) {
        return [];
    }
    return records.filter((record) => getLocationIds(record).some((locationId) => locationId != null &&
        Number(locationId) > 0 &&
        assigned.has(Number(locationId))));
}
//# sourceMappingURL=location-access.util.js.map