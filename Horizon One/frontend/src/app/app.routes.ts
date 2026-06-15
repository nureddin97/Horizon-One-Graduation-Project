import { Routes } from '@angular/router';
import { MainLayout } from './layout/pages/main-layout/main-layout';
import { DashboardHome } from './features/dashboard/dashboard-home/dashboard-home';
import { ItemsPage } from './features/items/items-page/items-page';
import { OrdersPage } from './features/orders/orders-page/orders-page';
import { LoginPage } from './features/auth/login-page/login-page';
import { SignupPage } from './features/auth/signup-page/signup-page';
import { TasksPage } from './features/tasks/tasks-page/tasks-page';
import { UsersPage } from './features/users/users-page/users-page';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { roleGuard } from './core/guards/role.guard';
import { unsavedChangesGuard } from './core/guards/unsaved-changes.guard';
import { NotificationsPage } from './features/notifications/notifications-page/notifications-page';
import { RequestsPage } from './features/requests/requests-page/requests-page';
import { ActivityPage } from './features/activity/activity-page/activity-page';
import { InventoryHistoryPage } from './features/inventory-history/inventory-history-page/inventory-history-page';
import { ManagementOverviewPage } from './features/management-overview/management-overview-page/management-overview-page';
import { OrderPrintPage } from './features/print/order-print-page/order-print-page';
import { ProductionJobPrintPage } from './features/print/production-job-print-page/production-job-print-page';
import { TaskPrintPage } from './features/print/task-print-page/task-print-page';
import { SuppliersPage } from './features/suppliers/suppliers-page/suppliers-page';
import { PurchaseOrdersPage } from './features/purchase-orders/purchase-orders-page/purchase-orders-page';
import { CompanySettingsPage } from './features/company/company-settings-page/company-settings-page';
import { StockLocationsPage } from './features/stock-locations/stock-locations-page/stock-locations-page';
import { StockTransfersPage } from './features/stock-transfers/stock-transfers-page/stock-transfers-page';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  {
    path: 'login',
    component: LoginPage,
    canActivate: [guestGuard],
  },
  {
    path: 'signup',
    component: SignupPage,
    canActivate: [guestGuard],
  },
  {
    path: 'print/orders/:id',
    component: OrderPrintPage,
    canActivate: [authGuard, roleGuard],
    data: {
      moduleKey: 'orders',
      roles: ['Admin', 'Manager', 'Sales'],
    },
  },
  {
    path: 'print/production-jobs/:id',
    component: ProductionJobPrintPage,
    canActivate: [authGuard, roleGuard],
    data: {
      moduleKey: 'productionJobs',
      roles: ['Admin', 'Manager'],
    },
  },
  {
    path: 'print/tasks/:id',
    component: TaskPrintPage,
    canActivate: [authGuard, roleGuard],
    data: {
      moduleKey: 'tasks',
      roles: ['Admin', 'Manager', 'Worker', 'Sales'],
    },
  },
  {
    path: '',
    component: MainLayout,
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        component: DashboardHome,
      },
      {
        path: 'management-overview',
        component: ManagementOverviewPage,
        canActivate: [roleGuard],
        data: {
          moduleKey: 'reports',
          roles: ['Admin', 'Manager'],
        },
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./features/reports/reports-page/reports-page').then(
            (m) => m.ReportsPage,
          ),
        canActivate: [roleGuard],
        data: {
          moduleKey: 'reports',
          roles: ['Admin', 'Manager'],
        },
      },
      {
        path: 'financial-records',
        loadComponent: () =>
          import(
            './features/financial-records/financial-records-page/financial-records-page'
          ).then((m) => m.FinancialRecordsPage),
        canActivate: [roleGuard],
        data: {
          moduleKey: 'financialRecords',
          roles: ['Admin', 'Manager'],
        },
      },
      {
        path: 'customers',
        loadComponent: () =>
          import('./features/customers/customers-page/customers-page').then(
            (m) => m.CustomersPage,
          ),
        canActivate: [roleGuard],
        canDeactivate: [unsavedChangesGuard],
        data: {
          moduleKey: 'customers',
          roles: ['Admin', 'Manager', 'Sales'],
        },
      },
      {
        path: 'items',
        component: ItemsPage,
        canActivate: [roleGuard],
        canDeactivate: [unsavedChangesGuard],
        data: {
          moduleKey: 'items',
          roles: ['Admin', 'Manager', 'Sales'],
        },
      },
      {
        path: 'products',
        redirectTo: 'items',
        pathMatch: 'full',
      },
      {
        path: 'orders',
        component: OrdersPage,
        canActivate: [roleGuard],
        canDeactivate: [unsavedChangesGuard],
        data: {
          moduleKey: 'orders',
          roles: ['Admin', 'Manager', 'Sales'],
        },
      },
      {
        path: 'quotations',
        loadComponent: () =>
          import('./features/quotations/quotations-page/quotations-page').then(
            (m) => m.QuotationsPage,
          ),
        canActivate: [roleGuard],
        canDeactivate: [unsavedChangesGuard],
        data: {
          moduleKey: 'quotations',
          roles: ['Admin', 'Manager', 'Sales'],
        },
      },
      {
        path: 'shipments',
        loadComponent: () =>
          import('./features/shipments/shipments-page/shipments-page').then(
            (m) => m.ShipmentsPage,
          ),
        canActivate: [roleGuard],
        data: {
          moduleKey: 'shipments',
          roles: ['Admin', 'Manager', 'Sales'],
        },
      },
      {
        path: 'returns',
        loadComponent: () =>
          import('./features/returns/returns-page/returns-page').then(
            (m) => m.ReturnsPage,
          ),
        canActivate: [roleGuard],
        canDeactivate: [unsavedChangesGuard],
        data: {
          moduleKey: 'returns',
          roles: ['Admin', 'Manager', 'Sales'],
        },
      },
      {
        path: 'suppliers',
        component: SuppliersPage,
        canActivate: [roleGuard],
        canDeactivate: [unsavedChangesGuard],
        data: {
          moduleKey: 'suppliers',
          roles: ['Admin', 'Manager'],
        },
      },
      {
        path: 'purchase-orders',
        component: PurchaseOrdersPage,
        canActivate: [roleGuard],
        canDeactivate: [unsavedChangesGuard],
        data: {
          moduleKey: 'purchaseOrders',
          roles: ['Admin', 'Manager'],
        },
      },
      {
        path: 'production-jobs',
        loadComponent: () =>
          import('./features/production/production-jobs-page/production-jobs-page').then(
            (m) => m.ProductionJobsPage,
          ),
        canActivate: [roleGuard],
        canDeactivate: [unsavedChangesGuard],
        data: {
          moduleKey: 'productionJobs',
          roles: ['Admin', 'Manager'],
        },
      },
      {
        path: 'tasks',
        component: TasksPage,
        canActivate: [roleGuard],
        canDeactivate: [unsavedChangesGuard],
        data: {
          moduleKey: 'tasks',
          roles: ['Admin', 'Manager', 'Worker', 'Sales'],
        },
      },
      {
        path: 'activity',
        component: ActivityPage,
        canActivate: [roleGuard],
        data: {
          moduleKey: 'activity',
          roles: ['Admin', 'Manager'],
        },
      },
      {
        path: 'stock-history',
        component: InventoryHistoryPage,
        canActivate: [roleGuard],
        data: {
          moduleKey: 'stockHistory',
          roles: ['Admin', 'Manager'],
        },
      },
      {
        path: 'stock-locations',
        component: StockLocationsPage,
        canActivate: [roleGuard],
        data: {
          moduleKey: 'stockLocations',
          roles: ['Admin', 'Manager'],
        },
      },
      {
        path: 'stock-transfers',
        component: StockTransfersPage,
        canActivate: [roleGuard],
        data: {
          moduleKey: 'stockTransfers',
          roles: ['Admin', 'Manager'],
        },
      },
      {
        path: 'notifications',
        component: NotificationsPage,
      },
      {
        path: 'requests',
        component: RequestsPage,
      },
      {
        path: 'users',
        component: UsersPage,
        canActivate: [roleGuard],
        canDeactivate: [unsavedChangesGuard],
        data: {
          moduleKey: 'users',
          roles: ['Admin'],
        },
      },
      {
        path: 'company-settings',
        component: CompanySettingsPage,
        canActivate: [roleGuard],
        canDeactivate: [unsavedChangesGuard],
        data: {
          moduleKey: 'companySettings',
          roles: ['Admin', 'Manager', 'Worker', 'Sales'],
        },
      },
    ],
  },
];
