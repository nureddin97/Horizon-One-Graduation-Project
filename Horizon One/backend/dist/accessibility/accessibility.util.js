"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ROLE_DEFAULT_ACCESS = exports.MODULE_KEYS = void 0;
exports.normalizeAccessLevel = normalizeAccessLevel;
exports.getRoleDefaultAccess = getRoleDefaultAccess;
exports.getModuleAccess = getModuleAccess;
exports.canViewModule = canViewModule;
exports.canEditModule = canEditModule;
exports.assertCanViewModule = assertCanViewModule;
exports.assertCanEditModule = assertCanEditModule;
exports.resolveAccessibility = resolveAccessibility;
const common_1 = require("@nestjs/common");
exports.MODULE_KEYS = [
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
exports.ROLE_DEFAULT_ACCESS = {
    Admin: Object.fromEntries(exports.MODULE_KEYS.map((moduleKey) => [moduleKey, 'editor'])),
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
function normalizeAccessLevel(value) {
    return value === 'viewer' || value === 'editor' || value === 'noAccess'
        ? value
        : 'noAccess';
}
function getRoleDefaultAccess(role, moduleKey) {
    return exports.ROLE_DEFAULT_ACCESS[role]?.[moduleKey] ?? 'noAccess';
}
function getModuleAccess(user, moduleKey) {
    if (user.isOwner || user.role === 'Admin') {
        return 'editor';
    }
    const custom = (user.accessibility ?? []).find((entry) => entry.moduleKey === moduleKey);
    if (custom) {
        return normalizeAccessLevel(custom.accessLevel);
    }
    return getRoleDefaultAccess(user.role, moduleKey);
}
function canViewModule(user, moduleKey) {
    return getModuleAccess(user, moduleKey) !== 'noAccess';
}
function canEditModule(user, moduleKey) {
    return getModuleAccess(user, moduleKey) === 'editor';
}
function assertCanViewModule(user, moduleKey) {
    if (!canViewModule(user, moduleKey)) {
        throw new common_1.ForbiddenException('You do not have access to this module.');
    }
}
function assertCanEditModule(user, moduleKey) {
    assertCanViewModule(user, moduleKey);
    if (!canEditModule(user, moduleKey)) {
        throw new common_1.ForbiddenException('You can view this module but cannot perform this action.');
    }
}
function resolveAccessibility(user) {
    return exports.MODULE_KEYS.map((moduleKey) => ({
        moduleKey,
        accessLevel: getModuleAccess(user, moduleKey),
    }));
}
//# sourceMappingURL=accessibility.util.js.map