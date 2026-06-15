"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UsersService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const user_schema_1 = require("./schemas/user.schema");
const password_service_1 = require("../auth/password.service");
const company_constants_1 = require("../companies/company.constants");
const counters_service_1 = require("../counters/counters.service");
const stock_location_schema_1 = require("../stock-locations/schemas/stock-location.schema");
const company_schema_1 = require("../companies/schemas/company.schema");
const accessibility_util_1 = require("../accessibility/accessibility.util");
const DEMO_PASSWORD = 'Password123!';
let UsersService = class UsersService {
    userModel;
    locationModel;
    companyModel;
    passwordService;
    countersService;
    constructor(userModel, locationModel, companyModel, passwordService, countersService) {
        this.userModel = userModel;
        this.locationModel = locationModel;
        this.companyModel = companyModel;
        this.passwordService = passwordService;
        this.countersService = countersService;
    }
    async onModuleInit() {
        const count = await this.userModel.countDocuments();
        const demoPasswordHash = await this.passwordService.hashPassword(DEMO_PASSWORD);
        if (count === 0) {
            await this.userModel.insertMany([
                {
                    id: 1,
                    companyId: company_constants_1.DEFAULT_COMPANY_ID,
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
                    companyId: company_constants_1.DEFAULT_COMPANY_ID,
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
                    companyId: company_constants_1.DEFAULT_COMPANY_ID,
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
                    companyId: company_constants_1.DEFAULT_COMPANY_ID,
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
        await this.userModel.updateMany({
            $or: [
                { passwordHash: { $exists: false } },
                { passwordHash: null },
                { passwordHash: '' },
            ],
        }, { $set: { passwordHash: demoPasswordHash } });
        await this.userModel.updateMany({
            $or: [
                { companyId: { $exists: false } },
                { companyId: null },
                { companyId: { $lte: 0 } },
            ],
        }, { $set: { companyId: company_constants_1.DEFAULT_COMPANY_ID } });
        await this.userModel.updateOne({
            email: 'admin@horizonone.local',
            role: 'Admin',
            status: { $ne: 'Active' },
        }, { $set: { status: 'Active' } });
        await this.userModel.updateMany({ assignedLocationIds: { $exists: false } }, { $set: { assignedLocationIds: [], assignedLocations: [] } });
        await this.userModel.updateMany({ accessibility: { $exists: false } }, { $set: { accessibility: [] } });
        await this.userModel.updateMany({ isOwner: { $exists: false } }, { $set: { isOwner: false } });
        await this.ensureCompanyOwners();
    }
    async getCurrentUserOrThrow(currentUserIdHeader) {
        const currentUserId = Number(currentUserIdHeader);
        if (!Number.isInteger(currentUserId) || currentUserId < 1) {
            throw new common_1.UnauthorizedException('No logged-in user found.');
        }
        const user = await this.userModel
            .findOne({ id: currentUserId, status: 'Active' })
            .lean();
        if (!user) {
            throw new common_1.UnauthorizedException('Logged-in user was not found or is inactive.');
        }
        return user;
    }
    ensureCanManageUsers(role) {
        if (role !== 'Admin') {
            throw new common_1.ForbiddenException('You do not have permission to manage users.');
        }
    }
    async findAll(currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanViewModule)(currentUser, 'users');
        const users = await this.userModel
            .find({ companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID })
            .sort({ id: 1 })
            .lean();
        if (['Admin', 'Manager'].includes(currentUser.role)) {
            return users.map((user) => this.toSafeUser(user));
        }
        return users.map((user) => this.toLookupUser(user));
    }
    async findLookup(currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        const users = await this.userModel
            .find({ companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID })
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
    async create(createUserDto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'users');
        this.ensureCanManageUsers(currentUser.role);
        const existingUser = await this.userModel
            .findOne({ email: createUserDto.email.trim().toLowerCase() })
            .lean();
        if (existingUser) {
            throw new common_1.ConflictException('A user with this email already exists.');
        }
        const lastUser = await this.userModel.findOne().sort({ id: -1 }).lean();
        const nextId = await this.countersService.next('users', lastUser?.id ?? 0);
        const password = this.cleanOptionalPassword(createUserDto.password);
        const locationAssignment = await this.resolveAssignedLocations(currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID, createUserDto.assignedLocationIds);
        const accessibility = this.normalizeAccessibility(createUserDto.role, createUserDto.accessibility);
        if (!password) {
            throw new common_1.BadRequestException('Password is required.');
        }
        const newUser = new this.userModel({
            id: nextId,
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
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
    async update(id, updateUserDto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'users');
        this.ensureCanManageUsers(currentUser.role);
        const existingUserWithEmail = await this.userModel
            .findOne({
            email: updateUserDto.email.trim().toLowerCase(),
            id: { $ne: id },
        })
            .lean();
        if (existingUserWithEmail) {
            throw new common_1.ConflictException('A user with this email already exists.');
        }
        const existingUser = await this.userModel
            .findOne({ id, companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID })
            .lean();
        if (!existingUser) {
            throw new common_1.NotFoundException('User not found.');
        }
        if (updateUserDto.status !== undefined &&
            updateUserDto.status !== existingUser.status) {
            throw new common_1.BadRequestException('Use activate or deactivate actions to change user status.');
        }
        if (existingUser.id === currentUser.id && existingUser.role === 'Admin') {
            if (updateUserDto.role !== 'Admin') {
                throw new common_1.ForbiddenException('Admin cannot remove their own admin access.');
            }
        }
        this.ensureOwnerUpdateSafety(existingUser, updateUserDto);
        this.ensureAdminTargetUpdateSafety(currentUser, existingUser, updateUserDto);
        const updateData = {
            name: updateUserDto.name.trim(),
            email: updateUserDto.email.trim().toLowerCase(),
            role: updateUserDto.role,
        };
        const locationAssignment = await this.resolveAssignedLocations(currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID, updateUserDto.assignedLocationIds);
        updateData.assignedLocationIds = locationAssignment.assignedLocationIds;
        updateData.assignedLocations = locationAssignment.assignedLocations;
        updateData.accessibility = this.normalizeAccessibility(updateUserDto.role, updateUserDto.accessibility);
        const password = this.cleanOptionalPassword(updateUserDto.password);
        if (password) {
            updateData.passwordHash =
                await this.passwordService.hashPassword(password);
        }
        const updatedUser = await this.userModel.findOneAndUpdate({ id, companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID }, updateData, { returnDocument: 'after', runValidators: true });
        if (!updatedUser) {
            throw new common_1.NotFoundException('User not found.');
        }
        return this.toSafeUser(updatedUser);
    }
    async updateAccessibility(id, accessibility, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'users');
        this.ensureCanManageUsers(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const targetUser = await this.userModel.findOne({ id, companyId }).lean();
        if (!targetUser) {
            throw new common_1.NotFoundException('User not found.');
        }
        if (targetUser.isOwner || targetUser.role === 'Admin') {
            const updatedAdmin = await this.userModel.findOneAndUpdate({ id, companyId }, { $set: { accessibility: [] } }, { returnDocument: 'after', runValidators: true });
            return this.toSafeUser(updatedAdmin ?? targetUser);
        }
        const updated = await this.userModel.findOneAndUpdate({ id, companyId }, {
            $set: {
                accessibility: this.normalizeAccessibility(targetUser.role, accessibility),
            },
        }, { returnDocument: 'after', runValidators: true });
        if (!updated) {
            throw new common_1.NotFoundException('User not found.');
        }
        return this.toSafeUser(updated);
    }
    async resetAccessibility(id, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'users');
        this.ensureCanManageUsers(currentUser.role);
        const updated = await this.userModel.findOneAndUpdate({ id, companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID }, { $set: { accessibility: [] } }, { returnDocument: 'after', runValidators: true });
        if (!updated) {
            throw new common_1.NotFoundException('User not found.');
        }
        return this.toSafeUser(updated);
    }
    async remove(_id, currentUserIdHeader) {
        await this.getCurrentUserOrThrow(currentUserIdHeader);
        throw new common_1.BadRequestException('User deletion is disabled. Deactivate the user instead.');
    }
    cleanOptionalPassword(password) {
        const trimmedPassword = String(password ?? '').trim();
        return trimmedPassword.length > 0 ? trimmedPassword : null;
    }
    toSafeUser(user) {
        return {
            id: user.id,
            companyId: user.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            name: user.name,
            email: user.email,
            role: user.role,
            isOwner: !!user.isOwner,
            status: user.status,
            assignedLocationIds: user.assignedLocationIds ?? [],
            assignedLocations: user.assignedLocations ?? [],
            accessibility: (0, accessibility_util_1.resolveAccessibility)(user),
        };
    }
    async deactivate(id, currentUserIdHeader, password) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'users');
        this.ensureCanManageUsers(currentUser.role);
        await this.verifyActingUserPassword(currentUser.id, password);
        const targetUser = await this.getManagedTargetUserOrThrow(id, currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
        this.ensureCanChangeUserStatus(currentUser, targetUser, 'Inactive');
        if (targetUser.status === 'Inactive') {
            return this.toSafeUser(targetUser);
        }
        const updated = await this.userModel.findOneAndUpdate({ id, companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID }, { $set: { status: 'Inactive' } }, { returnDocument: 'after', runValidators: true });
        return this.toSafeUser(updated ?? targetUser);
    }
    async activate(id, currentUserIdHeader, password) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'users');
        this.ensureCanManageUsers(currentUser.role);
        await this.verifyActingUserPassword(currentUser.id, password);
        const targetUser = await this.getManagedTargetUserOrThrow(id, currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
        this.ensureCanChangeUserStatus(currentUser, targetUser, 'Active');
        if (targetUser.status === 'Active') {
            return this.toSafeUser(targetUser);
        }
        const updated = await this.userModel.findOneAndUpdate({ id, companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID }, { $set: { status: 'Active' } }, { returnDocument: 'after', runValidators: true });
        return this.toSafeUser(updated ?? targetUser);
    }
    toLookupUser(user) {
        return {
            id: user.id,
            companyId: user.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            name: user.name,
            role: user.role,
            isOwner: !!user.isOwner,
            status: user.status,
            assignedLocationIds: user.assignedLocationIds ?? [],
            assignedLocations: user.assignedLocations ?? [],
        };
    }
    async resolveAssignedLocations(companyId, assignedLocationIds) {
        const ids = Array.from(new Set((assignedLocationIds ?? [])
            .map((id) => Number(id))
            .filter((id) => Number.isInteger(id) && id > 0)));
        if (ids.length === 0) {
            return { assignedLocationIds: [], assignedLocations: [] };
        }
        const locations = await this.locationModel
            .find({ companyId, id: { $in: ids } })
            .select({ id: 1, name: 1 })
            .lean();
        if (locations.length !== ids.length) {
            throw new common_1.BadRequestException('One or more assigned locations were not found.');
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
    normalizeAccessibility(role, accessibility) {
        if (role === 'Admin') {
            return [];
        }
        return (accessibility ?? [])
            .filter((entry) => accessibility_util_1.MODULE_KEYS.includes(entry.moduleKey) &&
            ['noAccess', 'viewer', 'editor'].includes(String(entry.accessLevel)))
            .filter((entry) => entry.accessLevel !== (0, accessibility_util_1.getRoleDefaultAccess)(role, entry.moduleKey))
            .map((entry) => ({
            moduleKey: entry.moduleKey,
            accessLevel: entry.accessLevel,
        }));
    }
    async ensureCompanyOwners() {
        const companies = await this.companyModel.find().select({ id: 1, createdByUserId: 1 }).lean();
        for (const company of companies) {
            const companyId = company.id ?? company_constants_1.DEFAULT_COMPANY_ID;
            const owners = await this.userModel
                .find({ companyId, isOwner: true })
                .sort({ id: 1 })
                .lean();
            if (owners.length > 0) {
                const preferredOwner = owners.find((owner) => owner.id === company.createdByUserId) ?? owners[0];
                await this.userModel.updateOne({ id: preferredOwner.id, companyId }, { $set: { isOwner: true, role: 'Admin', status: 'Active', accessibility: [] } });
                const duplicateOwnerIds = owners
                    .filter((owner) => owner.id !== preferredOwner.id)
                    .map((owner) => owner.id);
                if (duplicateOwnerIds.length > 0) {
                    await this.userModel.updateMany({ companyId, id: { $in: duplicateOwnerIds } }, { $set: { isOwner: false } });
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
            const fallbackAdmin = preferredAdmin ??
                (await this.userModel
                    .findOne({ companyId, role: 'Admin', status: 'Active' })
                    .sort({ id: 1 })
                    .lean()) ??
                (await this.userModel.findOne({ companyId, role: 'Admin' }).sort({ id: 1 }).lean());
            if (fallbackAdmin) {
                await this.userModel.updateOne({ id: fallbackAdmin.id, companyId }, { $set: { isOwner: true, role: 'Admin', status: 'Active', accessibility: [] } });
            }
        }
    }
    ensureOwnerUpdateSafety(targetUser, updateUserDto) {
        if (!targetUser.isOwner) {
            return;
        }
        if (updateUserDto.status !== 'Active') {
            throw new common_1.ForbiddenException('Owner cannot be deactivated.');
        }
        if (updateUserDto.role !== 'Admin') {
            throw new common_1.ForbiddenException('Owner must remain an Admin user.');
        }
    }
    ensureAdminTargetUpdateSafety(currentUser, targetUser, updateUserDto) {
        if (targetUser.role !== 'Admin' || currentUser.isOwner) {
            return;
        }
        if (updateUserDto.status !== 'Active' || updateUserDto.role !== 'Admin') {
            throw new common_1.ForbiddenException('Only the Owner can delete or deactivate Admin users.');
        }
    }
    async getManagedTargetUserOrThrow(id, companyId) {
        const targetUser = await this.userModel.findOne({ id, companyId }).lean();
        if (!targetUser) {
            throw new common_1.NotFoundException('User not found.');
        }
        return targetUser;
    }
    async verifyActingUserPassword(currentUserId, password) {
        const cleanPassword = String(password ?? '').trim();
        if (!cleanPassword) {
            throw new common_1.BadRequestException('Password is required.');
        }
        const currentUser = await this.userModel
            .findOne({ id: currentUserId, status: 'Active' })
            .select('+passwordHash')
            .lean();
        if (!currentUser?.passwordHash) {
            throw new common_1.UnauthorizedException('Logged-in user was not found or is inactive.');
        }
        const passwordMatches = await this.passwordService.verifyPassword(cleanPassword, currentUser.passwordHash);
        if (!passwordMatches) {
            throw new common_1.ForbiddenException('Incorrect password.');
        }
    }
    ensureCanChangeUserStatus(currentUser, targetUser, nextStatus) {
        if (targetUser.isOwner && nextStatus === 'Inactive') {
            throw new common_1.ForbiddenException('Owner cannot be deactivated.');
        }
        if (targetUser.isOwner) {
            return;
        }
        if (targetUser.id === currentUser.id && nextStatus === 'Inactive') {
            throw new common_1.ForbiddenException('Admin cannot deactivate their own account.');
        }
        if (targetUser.role === 'Admin' && !currentUser.isOwner) {
            throw new common_1.ForbiddenException(nextStatus === 'Active'
                ? 'Only the Owner can activate Admin users.'
                : 'Only the Owner can delete or deactivate Admin users.');
        }
    }
};
exports.UsersService = UsersService;
exports.UsersService = UsersService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __param(1, (0, mongoose_1.InjectModel)(stock_location_schema_1.StockLocation.name)),
    __param(2, (0, mongoose_1.InjectModel)(company_schema_1.Company.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        password_service_1.PasswordService,
        counters_service_1.CountersService])
], UsersService);
//# sourceMappingURL=users.service.js.map