"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.REJECTED_STATUS = exports.APPROVED_STATUS = exports.PENDING_STATUS = exports.ORDER_REOPEN_REQUEST = exports.PRODUCTION_JOB_REOPEN_REQUEST = exports.TASK_REOPEN_REQUEST = void 0;
exports.getRequestTitle = getRequestTitle;
exports.getRequestTypeLabel = getRequestTypeLabel;
exports.TASK_REOPEN_REQUEST = 'TaskReopen';
exports.PRODUCTION_JOB_REOPEN_REQUEST = 'ProductionJobReopen';
exports.ORDER_REOPEN_REQUEST = 'OrderReopen';
exports.PENDING_STATUS = 'Pending';
exports.APPROVED_STATUS = 'Approved';
exports.REJECTED_STATUS = 'Rejected';
function getRequestTitle(type) {
    if (type === exports.PRODUCTION_JOB_REOPEN_REQUEST) {
        return 'Production job reopen request';
    }
    if (type === exports.ORDER_REOPEN_REQUEST) {
        return 'Order reopen request';
    }
    return 'Task reopen request';
}
function getRequestTypeLabel(type) {
    if (type === exports.PRODUCTION_JOB_REOPEN_REQUEST) {
        return 'Production Jobs';
    }
    if (type === exports.ORDER_REOPEN_REQUEST) {
        return 'Orders';
    }
    return 'Tasks';
}
//# sourceMappingURL=request.constants.js.map