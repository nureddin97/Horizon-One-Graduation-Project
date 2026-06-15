export const TASK_REOPEN_REQUEST = 'TaskReopen';
export const PRODUCTION_JOB_REOPEN_REQUEST = 'ProductionJobReopen';
export const ORDER_REOPEN_REQUEST = 'OrderReopen';

export const PENDING_STATUS = 'Pending';
export const APPROVED_STATUS = 'Approved';
export const REJECTED_STATUS = 'Rejected';

export type AppRequestType =
  | typeof TASK_REOPEN_REQUEST
  | typeof PRODUCTION_JOB_REOPEN_REQUEST
  | typeof ORDER_REOPEN_REQUEST;

export type AppRequestStatus =
  | typeof PENDING_STATUS
  | typeof APPROVED_STATUS
  | typeof REJECTED_STATUS;

export function getRequestTitle(type: AppRequestType): string {
  if (type === PRODUCTION_JOB_REOPEN_REQUEST) {
    return 'Production job reopen request';
  }

  if (type === ORDER_REOPEN_REQUEST) {
    return 'Order reopen request';
  }

  return 'Task reopen request';
}

export function getRequestTypeLabel(type: AppRequestType): string {
  if (type === PRODUCTION_JOB_REOPEN_REQUEST) {
    return 'Production Jobs';
  }

  if (type === ORDER_REOPEN_REQUEST) {
    return 'Orders';
  }

  return 'Tasks';
}
