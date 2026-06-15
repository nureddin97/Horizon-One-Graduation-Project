import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../shared/interfaces/user.interface';
import { NotificationService } from '../../../core/services/notification.service';
import { RequestService } from '../../../core/services/request.service';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  filter,
  Observable,
  of,
  Subject,
  Subscription,
  switchMap,
  tap,
} from 'rxjs';
import { canViewModule, ModuleKey } from '../../../shared/utils/accessibility.util';
import { GlobalSearchService } from '../../../core/services/global-search.service';
import {
  GlobalSearchGroup,
  GlobalSearchResult,
} from '../../../shared/interfaces/global-search.interface';

type NavGroupLabel = 'Inventory' | 'Production' | 'Sales' | 'Purchasing' | 'Management' | 'Company';

type NavItem = {
  label: string;
  path: string;
  roles: string[];
  moduleKey?: ModuleKey;
  iconPath: string;
  group: NavGroupLabel | 'Dashboard';
};

type VisibleNavGroup = {
  label: NavGroupLabel;
  items: NavItem[];
  isOpen: boolean;
  isActive: boolean;
};

type GlobalSearchModuleOption = {
  value: string;
  label: string;
  moduleKey?: ModuleKey;
};

@Component({
  selector: 'app-main-layout',
  imports: [CommonModule, FormsModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.scss',
})
export class MainLayout implements OnInit, OnDestroy {
  @ViewChild('globalSearchBox') globalSearchBox?: ElementRef<HTMLElement>;

  currentUser: User | null = null;
  unreadNotificationCount$: Observable<number>;
  pendingRequestCount$: Observable<number>;
  sidebarCollapsed = false;
  currentRoutePath = '';
  dashboardNavItem: NavItem | null = null;
  visibleNavGroups: VisibleNavGroup[] = [];
  globalSearchQuery = '';
  globalSearchGroups: GlobalSearchGroup[] = [];
  globalSearchError = '';
  isGlobalSearchLoading = false;
  isGlobalSearchPanelOpen = false;
  hasGlobalSearchRun = false;
  selectedGlobalSearchModule = 'all';
  globalSearchModuleOptions: GlobalSearchModuleOption[] = [];
  readonly minGlobalSearchLength = 2;
  private readonly globalSearchInput$ = new Subject<{ query: string; module: string }>();
  private globalSearchRequestSubscription?: Subscription;
  private globalSearchStreamSubscription?: Subscription;

  private readonly openGroupLabels = new Set<NavGroupLabel>([
    'Inventory',
    'Production',
    'Sales',
    'Purchasing',
    'Management',
    'Company',
  ]);

  readonly navItems: NavItem[] = [
    {
      label: 'Dashboard',
      path: '/dashboard',
      roles: ['Admin', 'Manager', 'Worker', 'Sales'],
      iconPath: 'assets/icons/navigation/icon-dashboard.svg',
      group: 'Dashboard',
    },
    {
      label: 'Items',
      path: '/items',
      roles: ['Admin', 'Manager', 'Sales'],
      moduleKey: 'items',
      iconPath: 'assets/icons/navigation/icon-items-products.svg',
      group: 'Inventory',
    },
    {
      label: 'Stock History',
      path: '/stock-history',
      roles: ['Admin', 'Manager'],
      moduleKey: 'stockHistory',
      iconPath: 'assets/icons/navigation/icon-stock-history.svg',
      group: 'Inventory',
    },
    {
      label: 'Stock Locations',
      path: '/stock-locations',
      roles: ['Admin', 'Manager'],
      moduleKey: 'stockLocations',
      iconPath: 'assets/icons/navigation/icon-workspace-company.svg',
      group: 'Inventory',
    },
    {
      label: 'Stock Transfers',
      path: '/stock-transfers',
      roles: ['Admin', 'Manager'],
      moduleKey: 'stockTransfers',
      iconPath: 'assets/icons/navigation/icon-stock-history.svg',
      group: 'Inventory',
    },
    {
      label: 'Production Jobs',
      path: '/production-jobs',
      roles: ['Admin', 'Manager'],
      moduleKey: 'productionJobs',
      iconPath: 'assets/icons/navigation/icon-production.svg',
      group: 'Production',
    },
    {
      label: 'Tasks',
      path: '/tasks',
      roles: ['Admin', 'Manager', 'Worker', 'Sales'],
      moduleKey: 'tasks',
      iconPath: 'assets/icons/navigation/icon-tasks.svg',
      group: 'Production',
    },
    {
      label: 'Quotations',
      path: '/quotations',
      roles: ['Admin', 'Manager', 'Sales'],
      moduleKey: 'quotations',
      iconPath: 'assets/icons/navigation/icon-orders.svg',
      group: 'Sales',
    },
    {
      label: 'Orders',
      path: '/orders',
      roles: ['Admin', 'Manager', 'Sales'],
      moduleKey: 'orders',
      iconPath: 'assets/icons/navigation/icon-orders.svg',
      group: 'Sales',
    },
    {
      label: 'Shipments',
      path: '/shipments',
      roles: ['Admin', 'Manager', 'Sales'],
      moduleKey: 'shipments',
      iconPath: 'assets/icons/navigation/icon-stock-history.svg',
      group: 'Sales',
    },
    {
      label: 'Customers',
      path: '/customers',
      roles: ['Admin', 'Manager', 'Sales'],
      moduleKey: 'customers',
      iconPath: 'assets/icons/navigation/icon-customers.svg',
      group: 'Sales',
    },
    {
      label: 'Returns',
      path: '/returns',
      roles: ['Admin', 'Manager', 'Sales'],
      moduleKey: 'returns',
      iconPath: 'assets/icons/actions/icon-reopen-undo.svg',
      group: 'Sales',
    },
    {
      label: 'Suppliers',
      path: '/suppliers',
      roles: ['Admin', 'Manager'],
      moduleKey: 'suppliers',
      iconPath: 'assets/icons/navigation/icon-suppliers.svg',
      group: 'Purchasing',
    },
    {
      label: 'Purchase Orders',
      path: '/purchase-orders',
      roles: ['Admin', 'Manager'],
      moduleKey: 'purchaseOrders',
      iconPath: 'assets/icons/navigation/icon-purchasing.svg',
      group: 'Purchasing',
    },
    {
      label: 'Management Overview',
      path: '/management-overview',
      roles: ['Admin', 'Manager'],
      moduleKey: 'reports',
      iconPath: 'assets/icons/navigation/icon-reports-analytics.svg',
      group: 'Management',
    },
    {
      label: 'Reports',
      path: '/reports',
      roles: ['Admin', 'Manager'],
      moduleKey: 'reports',
      iconPath: 'assets/icons/navigation/icon-reports-analytics.svg',
      group: 'Management',
    },
    {
      label: 'Financial Records',
      path: '/financial-records',
      roles: ['Admin', 'Manager'],
      moduleKey: 'financialRecords',
      iconPath: 'assets/icons/navigation/icon-reports-analytics.svg',
      group: 'Management',
    },
    {
      label: 'Activity',
      path: '/activity',
      roles: ['Admin', 'Manager'],
      moduleKey: 'activity',
      iconPath: 'assets/icons/navigation/icon-activity-history.svg',
      group: 'Management',
    },
    {
      label: 'Requests',
      path: '/requests',
      roles: ['Admin', 'Manager', 'Worker', 'Sales'],
      iconPath: 'assets/icons/header/icon-requests-approval.svg',
      group: 'Management',
    },
    {
      label: 'Users',
      path: '/users',
      roles: ['Admin'],
      moduleKey: 'users',
      iconPath: 'assets/icons/navigation/icon-users.svg',
      group: 'Management',
    },
    {
      label: 'Company Settings',
      path: '/company-settings',
      roles: ['Admin'],
      moduleKey: 'companySettings',
      iconPath: 'assets/icons/navigation/icon-workspace-company.svg',
      group: 'Company',
    },
  ];

  readonly navGroupOrder: NavGroupLabel[] = [
    'Inventory',
    'Production',
    'Sales',
    'Purchasing',
    'Management',
    'Company',
  ];

  private readonly allGlobalSearchModuleOptions: GlobalSearchModuleOption[] = [
    { value: 'all', label: 'All' },
    { value: 'customers', label: 'Customers', moduleKey: 'customers' },
    { value: 'orders', label: 'Orders', moduleKey: 'orders' },
    { value: 'quotations', label: 'Quotations', moduleKey: 'quotations' },
    { value: 'shipments', label: 'Shipments', moduleKey: 'shipments' },
    { value: 'returns', label: 'Returns', moduleKey: 'returns' },
    { value: 'items', label: 'Items', moduleKey: 'items' },
    { value: 'stockLocations', label: 'Stock Locations', moduleKey: 'stockLocations' },
    { value: 'stockTransfers', label: 'Stock Transfers', moduleKey: 'stockTransfers' },
    { value: 'productionJobs', label: 'Production Jobs', moduleKey: 'productionJobs' },
    { value: 'tasks', label: 'Tasks', moduleKey: 'tasks' },
    { value: 'purchaseOrders', label: 'Purchase Orders', moduleKey: 'purchaseOrders' },
    { value: 'suppliers', label: 'Suppliers', moduleKey: 'suppliers' },
    { value: 'financialRecords', label: 'Financial Records', moduleKey: 'financialRecords' },
    { value: 'stockHistory', label: 'Stock History', moduleKey: 'stockHistory' },
    { value: 'requests', label: 'Requests' },
    { value: 'users', label: 'Users', moduleKey: 'users' },
  ];

  constructor(
    private authService: AuthService,
    private router: Router,
    private notificationService: NotificationService,
    private requestService: RequestService,
    private globalSearchService: GlobalSearchService,
    private cdr: ChangeDetectorRef,
  ) {
    this.unreadNotificationCount$ = this.notificationService.unreadCount$;
    this.pendingRequestCount$ = this.requestService.pendingReviewCount$;
  }

  ngOnInit(): void {
    this.sidebarCollapsed = this.readSidebarPreference();
    this.currentRoutePath = this.normalizeRoute(this.router.url);
    this.currentUser = this.authService.getCurrentUser();
    this.recomputeVisibleNavigation();
    this.recomputeGlobalSearchModules();
    this.setupGlobalSearchStream();
    this.authService.loadCurrentUser().subscribe({
      next: (user) => {
        this.currentUser = user;
        this.recomputeVisibleNavigation();
        this.recomputeGlobalSearchModules();
        this.cdr.detectChanges();
      },
      error: () => {
        this.currentUser = this.currentUser ?? this.authService.getCurrentUser();
        this.recomputeVisibleNavigation();
        this.recomputeGlobalSearchModules();
        this.cdr.detectChanges();
      },
    });
    this.notificationService.refreshUnreadCount();
    this.requestService.refreshPendingReviewCount();
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe((event) => {
      const navigation = event as NavigationEnd;
      this.currentRoutePath = this.normalizeRoute(navigation.urlAfterRedirects);
      this.openActiveGroup();
      this.recomputeVisibleNavigation();
      this.notificationService.refreshUnreadCount();
      this.requestService.refreshPendingReviewCount();
    });
  }

  ngOnDestroy(): void {
    this.globalSearchRequestSubscription?.unsubscribe();
    this.globalSearchStreamSubscription?.unsubscribe();
  }

  @HostListener('document:click', ['$event'])
  closeGlobalSearchOnOutsideClick(event: MouseEvent): void {
    const target = event.target as Node | null;

    if (!target || !this.globalSearchBox?.nativeElement.contains(target)) {
      this.closeGlobalSearchPanel();
    }
  }

  logout(): void {
    this.notificationService.resetUnreadCount();
    this.requestService.resetPendingReviewCount();
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  openNotifications(): void {
    this.router.navigate(['/notifications']);
  }

  openRequests(): void {
    this.router.navigate(['/requests']);
  }

  onGlobalSearchFocus(): void {
    this.isGlobalSearchPanelOpen =
      this.globalSearchQuery.trim().length >= this.minGlobalSearchLength ||
      this.isGlobalSearchLoading ||
      this.globalSearchGroups.length > 0 ||
      Boolean(this.globalSearchError);
  }

  onGlobalSearchInput(): void {
    this.globalSearchError = '';

    if (this.globalSearchQuery.trim().length < this.minGlobalSearchLength) {
      this.hasGlobalSearchRun = false;
      this.globalSearchGroups = [];
      this.isGlobalSearchLoading = false;
      this.isGlobalSearchPanelOpen = false;
      return;
    }

    this.isGlobalSearchPanelOpen = true;
    this.isGlobalSearchLoading = true;
    this.globalSearchInput$.next({
      query: this.globalSearchQuery,
      module: this.selectedGlobalSearchModule,
    });
  }

  onGlobalSearchModuleChange(): void {
    if (this.globalSearchQuery.trim().length < this.minGlobalSearchLength) {
      this.globalSearchGroups = [];
      this.globalSearchError = '';
      this.isGlobalSearchLoading = false;
      this.isGlobalSearchPanelOpen = false;
      return;
    }

    this.runGlobalSearch();
  }

  runGlobalSearch(): void {
    const query = this.globalSearchQuery.trim();
    this.globalSearchError = '';

    if (query.length < this.minGlobalSearchLength) {
      this.globalSearchGroups = [];
      this.hasGlobalSearchRun = false;
      this.isGlobalSearchLoading = false;
      this.isGlobalSearchPanelOpen = false;
      return;
    }

    this.isGlobalSearchPanelOpen = true;
    this.hasGlobalSearchRun = true;
    this.isGlobalSearchLoading = true;
    this.globalSearchRequestSubscription?.unsubscribe();
    this.globalSearchRequestSubscription = this.globalSearchService
      .search(query, this.selectedGlobalSearchModule)
      .subscribe({
      next: (response) => {
        this.globalSearchGroups = response.groups ?? [];
        this.isGlobalSearchLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.globalSearchGroups = [];
        this.globalSearchError = 'Search failed. Try again.';
        this.isGlobalSearchLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  shouldShowGlobalSearchPanel(): boolean {
    return (
      this.isGlobalSearchPanelOpen &&
      (this.globalSearchQuery.trim().length >= this.minGlobalSearchLength ||
        this.isGlobalSearchLoading ||
        this.globalSearchGroups.length > 0 ||
        Boolean(this.globalSearchError))
    );
  }

  closeGlobalSearchPanel(): void {
    this.isGlobalSearchPanelOpen = false;
    this.cdr.detectChanges();
  }

  handleGlobalSearchKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.runGlobalSearch();
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeGlobalSearchPanel();
    }
  }

  openGlobalSearchResult(result: GlobalSearchResult): void {
    this.closeGlobalSearchPanel();
    this.router.navigate([result.route], {
      queryParams: {
        search: result.title,
        selectedId: result.id,
        focus: result.id,
        entityType: result.entityType,
        fromGlobalSearch: true,
      },
    });
  }

  getGlobalSearchResultCount(): number {
    return this.globalSearchGroups.reduce((count, group) => count + group.results.length, 0);
  }

  trackSearchGroup(_: number, group: GlobalSearchGroup): string {
    return group.moduleKey;
  }

  trackSearchResult(_: number, result: GlobalSearchResult): string {
    return `${result.entityType}-${result.id}`;
  }

  toggleSidebar(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
    this.saveSidebarPreference();
  }

  toggleGroup(label: NavGroupLabel): void {
    if (this.isGroupActive(label)) {
      this.openGroupLabels.add(label);
    } else if (this.openGroupLabels.has(label)) {
      this.openGroupLabels.delete(label);
    } else {
      this.openGroupLabels.add(label);
    }

    this.recomputeVisibleNavigation();
  }

  trackNavGroup(_: number, group: VisibleNavGroup): string {
    return group.label;
  }

  trackNavItem(_: number, item: NavItem): string {
    return item.path;
  }

  getCurrentUserRoleLabel(): string {
    if (!this.currentUser) {
      return '';
    }

    return this.currentUser.isOwner ? 'Admin · Owner' : this.currentUser.role;
  }

  private recomputeVisibleNavigation(): void {
    if (!this.currentUser) {
      this.dashboardNavItem = null;
      this.visibleNavGroups = [];
      return;
    }

    const visibleItems = this.navItems.filter((item) =>
      item.moduleKey
        ? canViewModule(this.currentUser, item.moduleKey)
        : item.roles.includes(this.currentUser!.role),
    );
    this.dashboardNavItem =
      visibleItems.find((item) => item.group === 'Dashboard' && item.path === '/dashboard') ?? null;

    this.visibleNavGroups = this.navGroupOrder
      .map((label) => {
        const items = visibleItems.filter((item) => item.group === label);
        const isActive = items.some((item) => this.isRouteActive(item.path));

        if (isActive) {
          this.openGroupLabels.add(label);
        }

        return {
          label,
          items,
          isOpen: this.openGroupLabels.has(label),
          isActive,
        };
      })
      .filter((group) => group.items.length > 0);
  }

  private recomputeGlobalSearchModules(): void {
    if (!this.currentUser) {
      this.globalSearchModuleOptions = [{ value: 'all', label: 'All' }];
      this.selectedGlobalSearchModule = 'all';
      return;
    }

    this.globalSearchModuleOptions = this.allGlobalSearchModuleOptions.filter((option) => {
      if (option.value === 'all') {
        return true;
      }

      if (option.value === 'requests') {
        return true;
      }

      if (option.moduleKey === 'users' && this.currentUser?.role !== 'Admin') {
        return false;
      }

      return option.moduleKey ? canViewModule(this.currentUser, option.moduleKey) : false;
    });

    if (!this.globalSearchModuleOptions.some((option) => option.value === this.selectedGlobalSearchModule)) {
      this.selectedGlobalSearchModule = 'all';
    }
  }

  private setupGlobalSearchStream(): void {
    this.globalSearchStreamSubscription = this.globalSearchInput$
      .pipe(
        debounceTime(300),
        distinctUntilChanged(
          (previous, current) =>
            previous.query.trim() === current.query.trim() && previous.module === current.module,
        ),
        switchMap(({ query, module }) => {
          const trimmedQuery = query.trim();

          if (trimmedQuery.length < this.minGlobalSearchLength) {
            return of(null);
          }

          this.hasGlobalSearchRun = true;

          return this.globalSearchService.search(trimmedQuery, module).pipe(
            catchError(() => {
              this.globalSearchError = 'Search failed. Try again.';
              return of({ query: trimmedQuery, minLength: this.minGlobalSearchLength, limitPerModule: 0, groups: [] });
            }),
          );
        }),
        tap((response) => {
          if (!response) {
            return;
          }

          this.globalSearchGroups = response.groups ?? [];
          this.isGlobalSearchLoading = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe();
  }

  private openActiveGroup(): void {
    for (const label of this.navGroupOrder) {
      if (this.isGroupActive(label)) {
        this.openGroupLabels.add(label);
      }
    }
  }

  private isGroupActive(label: NavGroupLabel): boolean {
    return this.navItems.some((item) => item.group === label && this.isRouteActive(item.path));
  }

  private isRouteActive(path: string): boolean {
    return this.currentRoutePath === path || this.currentRoutePath.startsWith(`${path}/`);
  }

  private normalizeRoute(url: string): string {
    const [withoutQuery] = url.split('?');
    const [path] = withoutQuery.split('#');
    return path || '/dashboard';
  }

  private readSidebarPreference(): boolean {
    try {
      return sessionStorage.getItem('horizonOneSidebarCollapsed') === 'true';
    } catch {
      return false;
    }
  }

  private saveSidebarPreference(): void {
    try {
      sessionStorage.setItem('horizonOneSidebarCollapsed', String(this.sidebarCollapsed));
    } catch {
      // Session storage may be unavailable in a restricted browser context.
    }
  }
}
