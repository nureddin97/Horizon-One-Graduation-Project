import { ChangeDetectorRef, Component, HostListener, OnInit, Optional } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { User } from '../../../shared/interfaces/user.interface';
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';
import { StockLocationService } from '../../../core/services/stock-location.service';
import { StockLocation } from '../../../shared/interfaces/stock-location.interface';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { UNSAVED_CHANGES_MESSAGE } from '../../../core/guards/unsaved-changes.guard';
import { forkJoin } from 'rxjs';
import {
  ACCESS_LEVEL_LABELS,
  AccessLevel,
  getRoleDefaultAccess,
  ModuleDefinition,
  ModuleKey,
  MODULE_DEFINITIONS,
} from '../../../shared/utils/accessibility.util';
import { ActivatedRoute } from '@angular/router';

type UserActionModalType = 'deactivate' | 'activate';

@Component({
  selector: 'app-users-page',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './users-page.html',
  styleUrl: './users-page.scss',
})
export class UsersPage implements OnInit {
  searchTerm = '';
  selectedRole = 'All';

  users: User[] = [];
  currentUser: User | null = null;
  stockLocations: StockLocation[] = [];
  focusedUserId: number | null = null;
  selectedLocationIds: number[] = [];
  showAddForm = false;
  formError = '';
  isSaving = false;
  isEditMode = false;
  editingUserId: number | null = null;
  statusActionUserId: number | null = null;
  actionModalType: UserActionModalType | null = null;
  actionModalUser: User | null = null;
  actionModalPassword = '';
  private actionModalInitialSearchTerm = '';
  actionModalError = '';
  isActionModalSaving = false;
  showAccessModal = false;
  accessUser: User | null = null;
  accessSelections: Record<ModuleKey, AccessLevel> = {} as Record<ModuleKey, AccessLevel>;
  accessError = '';
  isSavingAccess = false;

  isLoading = true;
  loadError = '';

  userForm!: FormGroup<{
    name: FormControl<string>;
    email: FormControl<string>;
    role: FormControl<string>;
    status: FormControl<string>;
    password: FormControl<string>;
  }>;

  readonly accessLevelOptions: Array<{ value: AccessLevel; label: string }> = [
    { value: 'noAccess', label: ACCESS_LEVEL_LABELS.noAccess },
    { value: 'viewer', label: ACCESS_LEVEL_LABELS.viewer },
    { value: 'editor', label: ACCESS_LEVEL_LABELS.editor },
  ];

  readonly accessGroups = [
    'Sales',
    'Inventory',
    'Production',
    'Purchasing',
    'Management',
    'Company',
  ].map((group) => ({
    label: group,
    modules: MODULE_DEFINITIONS.filter((module) => module.group === group),
  }));

  constructor(
    private userService: UserService,
    private stockLocationService: StockLocationService,
    private authService: AuthService,
    @Optional() private route: ActivatedRoute | null,
    private cdr: ChangeDetectorRef,
    private fb: FormBuilder,
  ) {
    this.userForm = this.fb.nonNullable.group({
      name: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      role: ['Worker', [Validators.required]],
      status: ['Active', [Validators.required]],
      password: ['', [Validators.minLength(8)]],
    });
  }

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.route?.queryParamMap.subscribe((params) => {
      const search = params.get('search');
      const selectedId = Number(params.get('selectedId') ?? params.get('focus'));
      const fromGlobalSearch = params.get('fromGlobalSearch') === 'true';

      if (search !== null && !fromGlobalSearch) {
        this.searchTerm = search;
      }

      if (Number.isInteger(selectedId) && selectedId > 0) {
        this.focusedUserId = selectedId;
        this.scrollToFocusedUser();
      }
    });
    this.loadUsers();
  }

  @HostListener('window:beforeunload', ['$event'])
  warnBeforeUnload(event: BeforeUnloadEvent): void {
    if (!this.hasUnsavedChanges()) {
      return;
    }

    event.preventDefault();
    event.returnValue = UNSAVED_CHANGES_MESSAGE;
  }

  hasUnsavedChanges(): boolean {
    return (
      (this.showAddForm && !this.isSaving && this.userForm.dirty) ||
      (this.showAccessModal && !this.isSavingAccess)
    );
  }

  loadUsers(): void {
    this.isLoading = true;
    this.loadError = '';

    forkJoin({
      users: this.userService.getUsers(),
      locations: this.stockLocationService.getLocations(),
    }).subscribe({
      next: ({ users, locations }) => {
        this.users = [...users];
        const currentUserId = this.currentUser?.id ?? this.authService.getCurrentUser()?.id;
        const currentUserFromList = this.users.find((user) => user.id === currentUserId);
        this.currentUser = currentUserFromList ?? this.currentUser ?? this.authService.getCurrentUser();
        this.stockLocations = [...locations].filter((location) => location.status === 'Active');
        this.isLoading = false;
        this.scrollToFocusedUser();
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.handleLoadError(error, 'Failed to load users page.');
      },
    });
  }

  private scrollToFocusedUser(): void {
    if (this.focusedUserId === null) {
      return;
    }

    window.setTimeout(() => {
      document
        .getElementById(`user-row-${this.focusedUserId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  get filteredUsers(): User[] {
    const term = this.searchTerm.toLowerCase().trim();

    return this.users.filter((user) => {
      const matchesSearch =
        !term ||
        user.name.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term) ||
        user.role.toLowerCase().includes(term) ||
        user.status.toLowerCase().includes(term);
      const locationText = this.getAssignedLocationText(user).toLowerCase();
      const matchesLocation = !term || locationText.includes(term);

      const matchesRole = this.selectedRole === 'All' || user.role === this.selectedRole;

      return (matchesSearch || matchesLocation) && matchesRole;
    });
  }

  toggleAddForm(): void {
    this.showAddForm = !this.showAddForm;
    this.formError = '';

    if (this.showAddForm) {
      this.isEditMode = false;
      this.editingUserId = null;
      this.userForm.get('role')?.enable({ emitEvent: false });
      this.userForm.reset({
        name: '',
        email: '',
        role: 'Worker',
        status: 'Active',
        password: '',
      });
      this.selectedLocationIds = [];
    } else {
      this.isEditMode = false;
      this.editingUserId = null;
    }

    this.cdr.detectChanges();
  }

  startEdit(user: User): void {
    this.showAddForm = true;
    this.isEditMode = true;
    this.editingUserId = user.id;
    this.formError = '';

    this.userForm.patchValue({
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      password: '',
    });
    this.applyProtectedEditState(user);
    this.selectedLocationIds = [...(user.assignedLocationIds ?? [])];

    this.cdr.detectChanges();
  }

  saveUser(): void {
    this.formError = '';

    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      this.cdr.detectChanges();
      return;
    }

    this.isSaving = true;
    this.cdr.detectChanges();

    const formValue = this.userForm.getRawValue();
    const userData = {
      name: formValue.name,
      email: formValue.email,
      role: formValue.role,
      status: this.isEditMode ? this.getEditingUser()?.status ?? 'Active' : 'Active',
      password: formValue.password.trim() || undefined,
      assignedLocationIds: [...this.selectedLocationIds],
    };

    if (!this.isEditMode && !userData.password) {
      this.formError = 'Password is required.';
      this.isSaving = false;
      this.cdr.detectChanges();
      return;
    }

    if (this.isEditMode && this.editingUserId !== null) {
      this.userService.updateUser(this.editingUserId, userData).subscribe({
        next: () => {
          this.resetUserFormState();
          this.cdr.detectChanges();
          this.loadUsers();
        },
        error: (error) => {
          this.handleSaveError(error, 'Something went wrong while updating the user.');
        },
      });

      return;
    }

    this.userService.addUser(userData).subscribe({
      next: () => {
        this.resetUserFormState();
        this.cdr.detectChanges();
        this.loadUsers();
      },
      error: (error) => {
        this.handleSaveError(error, 'Something went wrong while saving the user.');
      },
    });
  }

  deactivateUser(user: User): void {
    if (!this.canDeactivateUser(user)) {
      return;
    }

    this.openActionModal('deactivate', user);
  }

  activateUser(user: User): void {
    if (!this.canActivateUser(user)) {
      return;
    }

    this.openActionModal('activate', user);
  }

  openAccessModal(user: User): void {
    this.accessUser = user;
    this.accessError = '';
    this.showAccessModal = true;
    this.accessSelections = this.buildAccessSelections(user);
    this.cdr.detectChanges();
  }

  closeAccessModal(): void {
    if (this.isSavingAccess) {
      return;
    }

    this.showAccessModal = false;
    this.accessUser = null;
    this.accessError = '';
    this.accessSelections = {} as Record<ModuleKey, AccessLevel>;
    this.cdr.detectChanges();
  }

  saveAccessSettings(): void {
    if (!this.accessUser || this.accessUser.isOwner || this.accessUser.role === 'Admin') {
      return;
    }

    this.isSavingAccess = true;
    this.accessError = '';
    this.cdr.detectChanges();

    const accessibility = MODULE_DEFINITIONS.map((module) => ({
      moduleKey: module.key,
      accessLevel: this.accessSelections[module.key],
    }));

    this.userService.updateAccessibility(this.accessUser.id, accessibility).subscribe({
      next: (updatedUser) => {
        this.applyUpdatedUser(updatedUser);
        this.isSavingAccess = false;
        this.closeAccessModal();
      },
      error: (error) => {
        this.isSavingAccess = false;
        this.accessError = getApiErrorMessage(
          error,
          'Something went wrong while saving access settings.',
        );
        this.cdr.detectChanges();
      },
    });
  }

  resetAccessSettings(): void {
    if (!this.accessUser || this.accessUser.isOwner || this.accessUser.role === 'Admin') {
      return;
    }

    this.isSavingAccess = true;
    this.accessError = '';
    this.cdr.detectChanges();

    this.userService.resetAccessibility(this.accessUser.id).subscribe({
      next: (updatedUser) => {
        this.applyUpdatedUser(updatedUser);
        this.accessUser = updatedUser;
        this.accessSelections = this.buildAccessSelections(updatedUser);
        this.isSavingAccess = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.isSavingAccess = false;
        this.accessError = getApiErrorMessage(
          error,
          'Something went wrong while resetting access settings.',
        );
        this.cdr.detectChanges();
      },
    });
  }

  getModuleDefaultAccess(user: User | null, moduleKey: ModuleKey): string {
    if (!user) {
      return '';
    }

    return ACCESS_LEVEL_LABELS[getRoleDefaultAccess(user.role, moduleKey)];
  }

  trackAccessGroup(_: number, group: { label: string }): string {
    return group.label;
  }

  trackAccessModule(_: number, module: ModuleDefinition): string {
    return module.key;
  }

  openActionModal(type: UserActionModalType, user: User): void {
    this.actionModalInitialSearchTerm = this.searchTerm;
    this.actionModalType = type;
    this.actionModalUser = user;
    this.actionModalPassword = '';
    this.actionModalError = '';
    this.isActionModalSaving = false;
    this.cdr.detectChanges();
    setTimeout(() => this.restoreActionModalSearchTerm(), 0);
  }

  closeActionModal(): void {
    if (this.isActionModalSaving) {
      return;
    }

    this.actionModalType = null;
    this.actionModalUser = null;
    this.actionModalPassword = '';
    this.actionModalError = '';
    this.restoreActionModalSearchTerm();
    this.cdr.detectChanges();
  }

  confirmUserAction(): void {
    if (
      !this.actionModalType ||
      !this.actionModalUser ||
      this.isActionModalConfirmDisabled()
    ) {
      return;
    }

    const user = this.actionModalUser;
    const password = this.actionModalPassword.trim();
    this.actionModalError = '';
    this.isActionModalSaving = true;

    if (this.actionModalType === 'deactivate') {
      this.statusActionUserId = user.id;
      this.userService.deactivateUser(user.id, password).subscribe({
        next: (updatedUser) => this.completeStatusAction(updatedUser),
        error: (error) => this.handleActionModalError(error, 'Could not deactivate this user.'),
      });
      return;
    }

    if (this.actionModalType === 'activate') {
      this.statusActionUserId = user.id;
      this.userService.activateUser(user.id, password).subscribe({
        next: (updatedUser) => this.completeStatusAction(updatedUser),
        error: (error) => this.handleActionModalError(error, 'Could not activate this user.'),
      });
    }
  }

  getActionModalTitle(): string {
    switch (this.actionModalType) {
      case 'deactivate':
        return 'Deactivate user';
      case 'activate':
        return 'Activate user';
      default:
        return '';
    }
  }

  getActionModalDescription(): string {
    switch (this.actionModalType) {
      case 'deactivate':
        return 'This user will not be able to log in or use Horizon One while inactive.';
      case 'activate':
        return 'This user will regain access according to their role and accessibility settings.';
      default:
        return '';
    }
  }

  getActionModalConfirmLabel(): string {
    if (this.isActionModalSaving) {
      switch (this.actionModalType) {
        case 'deactivate':
          return 'Deactivating...';
        case 'activate':
          return 'Activating...';
        default:
          return 'Working...';
      }
    }

    switch (this.actionModalType) {
      case 'deactivate':
        return 'Confirm Deactivate';
      case 'activate':
        return 'Confirm Activate';
      default:
        return 'Confirm';
    }
  }

  isDestructiveActionModal(): boolean {
    return this.actionModalType === 'deactivate';
  }

  isSuccessActionModal(): boolean {
    return this.actionModalType === 'activate';
  }

  isActionModalConfirmDisabled(): boolean {
    return this.isActionModalSaving || this.actionModalPassword.trim().length === 0;
  }

  private resetUserFormState(): void {
    this.userForm.get('role')?.enable({ emitEvent: false });
    this.userForm.reset({
      name: '',
      email: '',
      role: 'Worker',
      status: 'Active',
      password: '',
    });

    this.selectedLocationIds = [];
    this.showAddForm = false;
    this.isSaving = false;
    this.isEditMode = false;
    this.editingUserId = null;
    this.formError = '';
  }

  private buildAccessSelections(user: User): Record<ModuleKey, AccessLevel> {
    return MODULE_DEFINITIONS.reduce((selection, module) => {
      const custom = (user.accessibility ?? []).find((entry) => entry.moduleKey === module.key);
      selection[module.key] =
        (custom?.accessLevel as AccessLevel | undefined) ??
        getRoleDefaultAccess(user.role, module.key);
      return selection;
    }, {} as Record<ModuleKey, AccessLevel>);
  }

  private applyUpdatedUser(updatedUser: User): void {
    this.users = this.users.map((user) => (user.id === updatedUser.id ? updatedUser : user));
    this.cdr.detectChanges();
  }

  private completeStatusAction(updatedUser: User): void {
    this.applyUpdatedUser(updatedUser);
    this.statusActionUserId = null;
    this.closeCompletedActionModal();
  }

  private handleActionModalError(error: any, fallbackMessage: string): void {
    this.isActionModalSaving = false;
    this.statusActionUserId = null;
    this.restoreActionModalSearchTerm();
    this.actionModalError = getApiErrorMessage(error, fallbackMessage);
    this.cdr.detectChanges();
  }

  private closeCompletedActionModal(): void {
    this.isActionModalSaving = false;
    this.actionModalType = null;
    this.actionModalUser = null;
    this.actionModalPassword = '';
    this.actionModalError = '';
    this.restoreActionModalSearchTerm();
    this.cdr.detectChanges();
  }

  private restoreActionModalSearchTerm(): void {
    this.searchTerm = this.actionModalInitialSearchTerm;
  }

  toggleAssignedLocation(locationId: number): void {
    this.selectedLocationIds = this.selectedLocationIds.includes(locationId)
      ? this.selectedLocationIds.filter((id) => id !== locationId)
      : [...this.selectedLocationIds, locationId];
    this.userForm.markAsDirty();
  }

  getAssignedLocationText(user: User): string {
    if (user.role === 'Admin' || user.role === 'Manager') {
      return 'All locations';
    }

    const assigned = user.assignedLocations ?? [];

    if (assigned.length > 0) {
      return assigned.map((location) => location.name).join(', ');
    }

    return 'No assigned locations';
  }

  getRoleDisplay(user: User | null): string {
    if (!user) {
      return '';
    }

    return user.isOwner ? 'Admin' : user.role;
  }

  isOwner(user: User | null): boolean {
    return !!user?.isOwner;
  }

  isCurrentUserOwner(): boolean {
    return !!this.currentUser?.isOwner;
  }

  canDeactivateUser(user: User): boolean {
    if (user.status !== 'Active' || user.isOwner) {
      return false;
    }

    if (user.role === 'Admin' && !this.isCurrentUserOwner()) {
      return false;
    }

    return true;
  }

  canActivateUser(user: User): boolean {
    if (user.status !== 'Inactive' || user.isOwner) {
      return false;
    }

    if (user.role === 'Admin' && !this.isCurrentUserOwner()) {
      return false;
    }

    return true;
  }

  canOpenAccessModal(user: User): boolean {
    return !user.isOwner;
  }

  isEditingOwner(): boolean {
    return !!this.editingUserId && this.users.some((user) => user.id === this.editingUserId && user.isOwner);
  }

  isEditingProtectedAdmin(): boolean {
    return (
      !!this.editingUserId &&
      !this.isCurrentUserOwner() &&
      this.users.some((user) => user.id === this.editingUserId && user.role === 'Admin')
    );
  }

  private applyProtectedEditState(user: User): void {
    this.userForm.get('role')?.enable({ emitEvent: false });

    if (user.isOwner) {
      this.userForm.get('role')?.disable({ emitEvent: false });
      return;
    }

    if (user.role === 'Admin' && !this.isCurrentUserOwner()) {
      this.userForm.get('role')?.disable({ emitEvent: false });
    }
  }

  getEditingUser(): User | null {
    if (!this.editingUserId) {
      return null;
    }

    return this.users.find((user) => user.id === this.editingUserId) ?? null;
  }

  private handleSaveError(error: any, fallbackMessage: string): void {
    this.isSaving = false;
    this.formError = getApiErrorMessage(error, fallbackMessage);
    this.cdr.detectChanges();
  }

  private handleLoadError(error: any, fallbackMessage: string): void {
    console.error('Error loading users page:', error);
    this.loadError = getApiErrorMessage(error, fallbackMessage);
    this.isLoading = false;
    this.cdr.detectChanges();
  }
}
