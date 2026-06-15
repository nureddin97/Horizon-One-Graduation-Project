import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateUserDto } from './dto/create-user.dto';
import { User } from './schemas/user.schema';
import { PasswordService } from '../auth/password.service';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import { CountersService } from '../counters/counters.service';
import { StockLocation } from '../stock-locations/schemas/stock-location.schema';
import { Company } from '../companies/schemas/company.schema';
import {
  AccessLevel,
  MODULE_KEYS,
  ModuleKey,
  assertCanEditModule,
  assertCanViewModule,
  getRoleDefaultAccess,
  resolveAccessibility,
} from '../accessibility/accessibility.util';

const DEMO_PASSWORD = 'Password123!';
type UserWithPassword = User & { passwordHash?: string };
type SafeUser = Omit<User, 'passwordHash'>;
type AccessibilityEntry = { moduleKey: ModuleKey; accessLevel: AccessLevel };
type UserLookup = Pick<
  User,
  | 'id'
  | 'companyId'
  | 'name'
  | 'role'
  | 'isOwner'
  | 'status'
  | 'assignedLocationIds'
  | 'assignedLocations'
>;

@Injectable()
export class UsersService implements OnModuleInit {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    @InjectModel(StockLocation.name)
    private readonly locationModel: Model<StockLocation>,
    @InjectModel(Company.name)
    private readonly companyModel: Model<Company>,
    private readonly passwordService: PasswordService,
    private readonly countersService: CountersService,
  ) {}

  async onModuleInit() {
    const count = await this.userModel.countDocuments();
    const demoPasswordHash =
      await this.passwordService.hashPassword(DEMO_PASSWORD);

    if (count === 0) {
      await this.userModel.insertMany([
        {
          id: 1,
          companyId: DEFAULT_COMPANY_ID,
          name: 'Osama Admin',
          email: 'admin@horizonone.local',
          role: 'Admin',
          isOwner: true,
          status: 'Active',
          assignedLocationIds: [],
          assignedLocations: [],
          passwordHash: demoPasswordHash,
        },
        {
          id: 2,
          companyId: DEFAULT_COMPANY_ID,
          name: 'Sara Manager',
          email: 'manager@horizonone.local',
          role: 'Manager',
          status: 'Active',
          assignedLocationIds: [],
          assignedLocations: [],
          passwordHash: demoPasswordHash,
        },
        {
          id: 3,
          companyId: DEFAULT_COMPANY_ID,
          name: 'Ahmed Worker',
          email: 'worker@horizonone.local',
          role: 'Worker',
          status: 'Active',
          assignedLocationIds: [],
          assignedLocations: [],
          passwordHash: demoPasswordHash,
        },
        {
          id: 4,
          companyId: DEFAULT_COMPANY_ID,
          name: 'Maya Sales',
          email: 'sales@horizonone.local',
          role: 'Sales',
          status: 'Active',
          assignedLocationIds: [],
          assignedLocations: [],
          passwordHash: demoPasswordHash,
        },
      ]);
    }

    await this.userModel.updateMany(
      {
        $or: [
          { passwordHash: { $exists: false } },
          { passwordHash: null },
          { passwordHash: '' },
        ],
      },
      { $set: { passwordHash: demoPasswordHash } },
    );

    await this.userModel.updateMany(
      {
        $or: [
          { companyId: { $exists: false } },
          { companyId: null },
          { companyId: { $lte: 0 } },
        ],
      },
      { $set: { companyId: DEFAULT_COMPANY_ID } },
    );

    await this.userModel.updateOne(
      {
        email: 'admin@horizonone.local',
        role: 'Admin',
        status: { $ne: 'Active' },
      },
      { $set: { status: 'Active' } },
    );

    await this.userModel.updateMany(
      { assignedLocationIds: { $exists: false } },
      { $set: { assignedLocationIds: [], assignedLocations: [] } },
    );

    await this.userModel.updateMany(
      { accessibility: { $exists: false } },
      { $set: { accessibility: [] } },
    );

    await this.userModel.updateMany(
      { isOwner: { $exists: false } },
      { $set: { isOwner: false } },
    );

    await this.ensureCompanyOwners();
  }

  private async getCurrentUserOrThrow(
    currentUserIdHeader: string,
  ): Promise<User> {
    const currentUserId = Number(currentUserIdHeader);

    if (!Number.isInteger(currentUserId) || currentUserId < 1) {
      throw new UnauthorizedException('No logged-in user found.');
    }

    const user = await this.userModel
      .findOne({ id: currentUserId, status: 'Active' })
      .lean();

    if (!user) {
      throw new UnauthorizedException(
        'Logged-in user was not found or is inactive.',
      );
    }

    return user;
  }

  private ensureCanManageUsers(role: string): void {
    if (role !== 'Admin') {
      throw new ForbiddenException(
        'You do not have permission to manage users.',
      );
    }
  }

  async findAll(currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanViewModule(currentUser, 'users');

    const users = await this.userModel
      .find({ companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID })
      .sort({ id: 1 })
      .lean();

    if (['Admin', 'Manager'].includes(currentUser.role)) {
      return users.map((user) => this.toSafeUser(user));
    }

    return users.map((user) => this.toLookupUser(user));
  }

  async findLookup(currentUserIdHeader: string): Promise<UserLookup[]> {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);

    const users = await this.userModel
      .find({ companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID })
      .sort({ id: 1 })
      .select({
        id: 1,
        companyId: 1,
        name: 1,
        role: 1,
        isOwner: 1,
        status: 1,
        assignedLocationIds: 1,
        assignedLocations: 1,
      })
      .lean();

    return users.map((user) => this.toLookupUser(user));
  }

  async create(createUserDto: CreateUserDto, currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'users');
    this.ensureCanManageUsers(currentUser.role);

    const existingUser = await this.userModel
      .findOne({ email: createUserDto.email.trim().toLowerCase() })
      .lean();

    if (existingUser) {
      throw new ConflictException('A user with this email already exists.');
    }

    const lastUser = await this.userModel.findOne().sort({ id: -1 }).lean();
    const nextId = await this.countersService.next('users', lastUser?.id ?? 0);
    const password = this.cleanOptionalPassword(createUserDto.password);
    const locationAssignment = await this.resolveAssignedLocations(
      currentUser.companyId ?? DEFAULT_COMPANY_ID,
      createUserDto.assignedLocationIds,
    );
    const accessibility = this.normalizeAccessibility(
      createUserDto.role,
      createUserDto.accessibility,
    );

    if (!password) {
      throw new BadRequestException('Password is required.');
    }

    const newUser = new this.userModel({
      id: nextId,
      companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
      name: createUserDto.name.trim(),
      email: createUserDto.email.trim().toLowerCase(),
      role: createUserDto.role,
      isOwner: false,
      status: createUserDto.status,
      assignedLocationIds: locationAssignment.assignedLocationIds,
      assignedLocations: locationAssignment.assignedLocations,
      accessibility,
      passwordHash: await this.passwordService.hashPassword(password),
    });

    const savedUser = await newUser.save();

    return this.toSafeUser(savedUser);
  }

  async update(
    id: number,
    updateUserDto: CreateUserDto,
    currentUserIdHeader: string,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'users');
    this.ensureCanManageUsers(currentUser.role);

    const existingUserWithEmail = await this.userModel
      .findOne({
        email: updateUserDto.email.trim().toLowerCase(),
        id: { $ne: id },
      })
      .lean();

    if (existingUserWithEmail) {
      throw new ConflictException('A user with this email already exists.');
    }

    const existingUser = await this.userModel
      .findOne({ id, companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID })
      .lean();

    if (!existingUser) {
      throw new NotFoundException('User not found.');
    }

    if (
      updateUserDto.status !== undefined &&
      updateUserDto.status !== existingUser.status
    ) {
      throw new BadRequestException(
        'Use activate or deactivate actions to change user status.',
      );
    }

    if (existingUser.id === currentUser.id && existingUser.role === 'Admin') {
      if (updateUserDto.role !== 'Admin') {
        throw new ForbiddenException('Admin cannot remove their own admin access.');
      }
    }

    this.ensureOwnerUpdateSafety(existingUser, updateUserDto);
    this.ensureAdminTargetUpdateSafety(currentUser, existingUser, updateUserDto);

    const updateData: Partial<User> = {
      name: updateUserDto.name.trim(),
      email: updateUserDto.email.trim().toLowerCase(),
      role: updateUserDto.role,
    };
    const locationAssignment = await this.resolveAssignedLocations(
      currentUser.companyId ?? DEFAULT_COMPANY_ID,
      updateUserDto.assignedLocationIds,
    );
    updateData.assignedLocationIds = locationAssignment.assignedLocationIds;
    updateData.assignedLocations = locationAssignment.assignedLocations;
    updateData.accessibility = this.normalizeAccessibility(
      updateUserDto.role,
      updateUserDto.accessibility,
    );
    const password = this.cleanOptionalPassword(updateUserDto.password);

    if (password) {
      updateData.passwordHash =
        await this.passwordService.hashPassword(password);
    }

    const updatedUser = await this.userModel.findOneAndUpdate(
      { id, companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID },
      updateData,
      { returnDocument: 'after', runValidators: true },
    );

    if (!updatedUser) {
      throw new NotFoundException('User not found.');
    }

    return this.toSafeUser(updatedUser);
  }

  async updateAccessibility(
    id: number,
    accessibility: AccessibilityEntry[] | undefined,
    currentUserIdHeader: string,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'users');
    this.ensureCanManageUsers(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const targetUser = await this.userModel.findOne({ id, companyId }).lean();

    if (!targetUser) {
      throw new NotFoundException('User not found.');
    }

    if (targetUser.isOwner || targetUser.role === 'Admin') {
      const updatedAdmin = await this.userModel.findOneAndUpdate(
        { id, companyId },
        { $set: { accessibility: [] } },
        { returnDocument: 'after', runValidators: true },
      );

      return this.toSafeUser(updatedAdmin ?? targetUser);
    }

    const updated = await this.userModel.findOneAndUpdate(
      { id, companyId },
      {
        $set: {
          accessibility: this.normalizeAccessibility(targetUser.role, accessibility),
        },
      },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updated) {
      throw new NotFoundException('User not found.');
    }

    return this.toSafeUser(updated);
  }

  async resetAccessibility(id: number, currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'users');
    this.ensureCanManageUsers(currentUser.role);
    const updated = await this.userModel.findOneAndUpdate(
      { id, companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID },
      { $set: { accessibility: [] } },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updated) {
      throw new NotFoundException('User not found.');
    }

    return this.toSafeUser(updated);
  }

  async remove(_id: number, currentUserIdHeader: string) {
    await this.getCurrentUserOrThrow(currentUserIdHeader);

    throw new BadRequestException(
      'User deletion is disabled. Deactivate the user instead.',
    );
  }

  private cleanOptionalPassword(password?: string): string | null {
    const trimmedPassword = String(password ?? '').trim();

    return trimmedPassword.length > 0 ? trimmedPassword : null;
  }

  private toSafeUser(user: UserWithPassword): SafeUser {
    return {
      id: user.id,
      companyId: user.companyId ?? DEFAULT_COMPANY_ID,
      name: user.name,
      email: user.email,
      role: user.role,
      isOwner: !!user.isOwner,
      status: user.status,
      assignedLocationIds: user.assignedLocationIds ?? [],
      assignedLocations: user.assignedLocations ?? [],
      accessibility: resolveAccessibility(user),
    };
  }

  async deactivate(id: number, currentUserIdHeader: string, password?: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'users');
    this.ensureCanManageUsers(currentUser.role);
    await this.verifyActingUserPassword(currentUser.id, password);

    const targetUser = await this.getManagedTargetUserOrThrow(
      id,
      currentUser.companyId ?? DEFAULT_COMPANY_ID,
    );

    this.ensureCanChangeUserStatus(currentUser, targetUser, 'Inactive');

    if (targetUser.status === 'Inactive') {
      return this.toSafeUser(targetUser);
    }

    const updated = await this.userModel.findOneAndUpdate(
      { id, companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID },
      { $set: { status: 'Inactive' } },
      { returnDocument: 'after', runValidators: true },
    );

    return this.toSafeUser(updated ?? targetUser);
  }

  async activate(id: number, currentUserIdHeader: string, password?: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'users');
    this.ensureCanManageUsers(currentUser.role);
    await this.verifyActingUserPassword(currentUser.id, password);

    const targetUser = await this.getManagedTargetUserOrThrow(
      id,
      currentUser.companyId ?? DEFAULT_COMPANY_ID,
    );

    this.ensureCanChangeUserStatus(currentUser, targetUser, 'Active');

    if (targetUser.status === 'Active') {
      return this.toSafeUser(targetUser);
    }

    const updated = await this.userModel.findOneAndUpdate(
      { id, companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID },
      { $set: { status: 'Active' } },
      { returnDocument: 'after', runValidators: true },
    );

    return this.toSafeUser(updated ?? targetUser);
  }

  private toLookupUser(user: User): UserLookup {
    return {
      id: user.id,
      companyId: user.companyId ?? DEFAULT_COMPANY_ID,
      name: user.name,
      role: user.role,
      isOwner: !!user.isOwner,
      status: user.status,
      assignedLocationIds: user.assignedLocationIds ?? [],
      assignedLocations: user.assignedLocations ?? [],
    };
  }

  private async resolveAssignedLocations(
    companyId: number,
    assignedLocationIds?: number[],
  ): Promise<Pick<User, 'assignedLocationIds' | 'assignedLocations'>> {
    const ids = Array.from(
      new Set(
        (assignedLocationIds ?? [])
          .map((id) => Number(id))
          .filter((id) => Number.isInteger(id) && id > 0),
      ),
    );

    if (ids.length === 0) {
      return { assignedLocationIds: [], assignedLocations: [] };
    }

    const locations = await this.locationModel
      .find({ companyId, id: { $in: ids } })
      .select({ id: 1, name: 1 })
      .lean();

    if (locations.length !== ids.length) {
      throw new BadRequestException(
        'One or more assigned locations were not found.',
      );
    }

    const locationById = new Map(locations.map((location) => [location.id, location]));

    return {
      assignedLocationIds: ids,
      assignedLocations: ids.map((id) => {
        const location = locationById.get(id);
        return {
          id,
          name: location?.name ?? `Location #${id}`,
        };
      }),
    };
  }

  private normalizeAccessibility(
    role: string,
    accessibility?: Array<{ moduleKey?: string; accessLevel?: string }>,
  ): AccessibilityEntry[] {
    if (role === 'Admin') {
      return [];
    }

    return (accessibility ?? [])
      .filter(
        (entry): entry is AccessibilityEntry =>
          MODULE_KEYS.includes(entry.moduleKey as ModuleKey) &&
          ['noAccess', 'viewer', 'editor'].includes(String(entry.accessLevel)),
      )
      .filter((entry) => entry.accessLevel !== getRoleDefaultAccess(role, entry.moduleKey))
      .map((entry) => ({
        moduleKey: entry.moduleKey,
        accessLevel: entry.accessLevel,
      }));
  }

  private async ensureCompanyOwners(): Promise<void> {
    const companies = await this.companyModel.find().select({ id: 1, createdByUserId: 1 }).lean();

    for (const company of companies) {
      const companyId = company.id ?? DEFAULT_COMPANY_ID;
      const owners = await this.userModel
        .find({ companyId, isOwner: true })
        .sort({ id: 1 })
        .lean();

      if (owners.length > 0) {
        const preferredOwner =
          owners.find((owner) => owner.id === company.createdByUserId) ?? owners[0];
        await this.userModel.updateOne(
          { id: preferredOwner.id, companyId },
          { $set: { isOwner: true, role: 'Admin', status: 'Active', accessibility: [] } },
        );

        const duplicateOwnerIds = owners
          .filter((owner) => owner.id !== preferredOwner.id)
          .map((owner) => owner.id);

        if (duplicateOwnerIds.length > 0) {
          await this.userModel.updateMany(
            { companyId, id: { $in: duplicateOwnerIds } },
            { $set: { isOwner: false } },
          );
        }

        continue;
      }

      const preferredAdmin = await this.userModel
        .findOne({
          companyId,
          role: 'Admin',
          ...(company.createdByUserId ? { id: company.createdByUserId } : {}),
        })
        .lean();
      const fallbackAdmin =
        preferredAdmin ??
        (await this.userModel
          .findOne({ companyId, role: 'Admin', status: 'Active' })
          .sort({ id: 1 })
          .lean()) ??
        (await this.userModel.findOne({ companyId, role: 'Admin' }).sort({ id: 1 }).lean());

      if (fallbackAdmin) {
        await this.userModel.updateOne(
          { id: fallbackAdmin.id, companyId },
          { $set: { isOwner: true, role: 'Admin', status: 'Active', accessibility: [] } },
        );
      }
    }
  }

  private ensureOwnerUpdateSafety(
    targetUser: User,
    updateUserDto: CreateUserDto,
  ): void {
    if (!targetUser.isOwner) {
      return;
    }

    if (updateUserDto.status !== 'Active') {
      throw new ForbiddenException('Owner cannot be deactivated.');
    }

    if (updateUserDto.role !== 'Admin') {
      throw new ForbiddenException('Owner must remain an Admin user.');
    }
  }

  private ensureAdminTargetUpdateSafety(
    currentUser: User,
    targetUser: User,
    updateUserDto: CreateUserDto,
  ): void {
    if (targetUser.role !== 'Admin' || currentUser.isOwner) {
      return;
    }

    if (updateUserDto.status !== 'Active' || updateUserDto.role !== 'Admin') {
      throw new ForbiddenException(
        'Only the Owner can delete or deactivate Admin users.',
      );
    }
  }

  private async getManagedTargetUserOrThrow(
    id: number,
    companyId: number,
  ): Promise<User> {
    const targetUser = await this.userModel.findOne({ id, companyId }).lean();

    if (!targetUser) {
      throw new NotFoundException('User not found.');
    }

    return targetUser;
  }

  private async verifyActingUserPassword(
    currentUserId: number,
    password?: string,
  ): Promise<void> {
    const cleanPassword = String(password ?? '').trim();

    if (!cleanPassword) {
      throw new BadRequestException('Password is required.');
    }

    const currentUser = await this.userModel
      .findOne({ id: currentUserId, status: 'Active' })
      .select('+passwordHash')
      .lean<UserWithPassword>();

    if (!currentUser?.passwordHash) {
      throw new UnauthorizedException(
        'Logged-in user was not found or is inactive.',
      );
    }

    const passwordMatches = await this.passwordService.verifyPassword(
      cleanPassword,
      currentUser.passwordHash,
    );

    if (!passwordMatches) {
      throw new ForbiddenException('Incorrect password.');
    }
  }

  private ensureCanChangeUserStatus(
    currentUser: User,
    targetUser: User,
    nextStatus: 'Active' | 'Inactive',
  ): void {
    if (targetUser.isOwner && nextStatus === 'Inactive') {
      throw new ForbiddenException('Owner cannot be deactivated.');
    }

    if (targetUser.isOwner) {
      return;
    }

    if (targetUser.id === currentUser.id && nextStatus === 'Inactive') {
      throw new ForbiddenException('Admin cannot deactivate their own account.');
    }

    if (targetUser.role === 'Admin' && !currentUser.isOwner) {
      throw new ForbiddenException(
        nextStatus === 'Active'
          ? 'Only the Owner can activate Admin users.'
          : 'Only the Owner can delete or deactivate Admin users.',
      );
    }
  }
}
