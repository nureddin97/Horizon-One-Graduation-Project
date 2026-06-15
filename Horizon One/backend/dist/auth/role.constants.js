"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CUSTOMER_ITEM_ORDER_ROLES = exports.OPERATIONAL_ROLES = exports.MANAGEMENT_ROLES = exports.SALES_ROLE = exports.WORKER_ROLE = exports.MANAGER_ROLE = exports.ADMIN_ROLE = void 0;
exports.hasRole = hasRole;
exports.ADMIN_ROLE = 'Admin';
exports.MANAGER_ROLE = 'Manager';
exports.WORKER_ROLE = 'Worker';
exports.SALES_ROLE = 'Sales';
exports.MANAGEMENT_ROLES = [exports.ADMIN_ROLE, exports.MANAGER_ROLE];
exports.OPERATIONAL_ROLES = [
    exports.ADMIN_ROLE,
    exports.MANAGER_ROLE,
    exports.WORKER_ROLE,
    exports.SALES_ROLE,
];
exports.CUSTOMER_ITEM_ORDER_ROLES = [
    exports.ADMIN_ROLE,
    exports.MANAGER_ROLE,
    exports.SALES_ROLE,
];
function hasRole(role, allowedRoles) {
    return allowedRoles.includes(role);
}
//# sourceMappingURL=role.constants.js.map