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
exports.CustomersService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const customer_schema_1 = require("./schemas/customer.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const counters_service_1 = require("../counters/counters.service");
const company_constants_1 = require("../companies/company.constants");
const accessibility_util_1 = require("../accessibility/accessibility.util");
let CustomersService = class CustomersService {
    customerModel;
    userModel;
    countersService;
    constructor(customerModel, userModel, countersService) {
        this.customerModel = customerModel;
        this.userModel = userModel;
        this.countersService = countersService;
    }
    async onModuleInit() {
        const count = await this.customerModel.countDocuments();
        if (count === 0) {
            await this.customerModel.insertMany([
                {
                    id: 1,
                    companyId: company_constants_1.DEFAULT_COMPANY_ID,
                    name: 'Ahmed',
                    surname: 'Ali',
                    customerType: 'Company',
                    companyName: 'Alpha Trade',
                    email: 'ahmed@example.com',
                    phone: '+90 555 111 2233',
                    company: 'Alpha Trade',
                    status: 'Active',
                    labels: ['Wholesale', 'Frequent buyer', 'Important'],
                    defaultPaymentTerms: 'Net 15',
                    addresses: [
                        {
                            title: 'Main office',
                            address: 'Ataturk Cd. No: 12',
                            state: 'Istanbul',
                            country: 'Turkey',
                            phone: '+90 555 111 2233',
                            isDefault: true,
                        },
                    ],
                    createdByUserId: 4,
                },
                {
                    id: 2,
                    companyId: company_constants_1.DEFAULT_COMPANY_ID,
                    name: 'Sara',
                    surname: 'Mohamed',
                    customerType: 'Company',
                    companyName: 'Bright Solutions',
                    email: 'sara@example.com',
                    phone: '+90 555 222 3344',
                    company: 'Bright Solutions',
                    status: 'Active',
                    labels: ['VIP', 'Retail'],
                    defaultPaymentTerms: 'Prepaid',
                    addresses: [
                        {
                            title: 'Showroom',
                            address: 'Bagdat Cd. No: 45',
                            state: 'Istanbul',
                            country: 'Turkey',
                            phone: '+90 555 222 3344',
                            isDefault: true,
                        },
                    ],
                    createdByUserId: 4,
                },
                {
                    id: 3,
                    companyId: company_constants_1.DEFAULT_COMPANY_ID,
                    name: 'Omar',
                    surname: 'Khaled',
                    customerType: 'Individual',
                    companyName: '',
                    email: 'omar@example.com',
                    phone: '+90 555 333 4455',
                    company: 'Delta Store',
                    status: 'Inactive',
                    labels: ['Late payer'],
                    addresses: [
                        {
                            title: 'Home',
                            address: 'Cumhuriyet Mah. 18',
                            state: 'Ankara',
                            country: 'Turkey',
                            phone: '+90 555 333 4455',
                            isDefault: true,
                        },
                    ],
                    createdByUserId: 4,
                },
            ]);
        }
        const defaultOwner = (await this.userModel
            .findOne({ role: 'Sales' })
            .sort({ id: 1 })
            .lean()) ??
            (await this.userModel.findOne({ role: 'Admin' }).sort({ id: 1 }).lean());
        if (defaultOwner) {
            await this.customerModel.updateMany({
                $or: [
                    { createdByUserId: { $exists: false } },
                    { createdByUserId: null },
                ],
            }, { $set: { createdByUserId: defaultOwner.id } });
        }
        await this.customerModel.updateMany({ customerType: { $exists: false } }, { $set: { customerType: 'Company', labels: [], addresses: [] } });
    }
    normalizeLabels(labels) {
        return Array.from(new Set((labels ?? [])
            .map((label) => label.trim())
            .filter((label) => label.length > 0))).slice(0, 12);
    }
    normalizeAddresses(addresses) {
        const normalized = (addresses ?? [])
            .map((address, index) => {
            const line = (address.address || address.addressLine || '').trim();
            const state = (address.state ||
                address.stateProvince ||
                address.city ||
                '').trim();
            const phone = (address.phone || address.contactPhone || '').trim();
            return {
                title: address.title?.trim() || 'Address',
                address: line,
                state,
                country: address.country?.trim() || '',
                phone,
                addressLine: line,
                city: state,
                stateProvince: state,
                postalCode: address.postalCode?.trim() || '',
                contactPerson: address.contactPerson?.trim() || '',
                contactPhone: phone,
                isDefault: index === 0 || !!address.isDefault,
                notes: address.notes?.trim() || '',
            };
        })
            .filter((address) => address.address && address.state && address.country)
            .slice(0, 8);
        if (normalized.length > 0 && !normalized.some((address) => address.isDefault)) {
            normalized[0].isDefault = true;
        }
        let defaultUsed = false;
        return normalized.map((address) => {
            if (!address.isDefault) {
                return address;
            }
            if (defaultUsed) {
                return { ...address, isDefault: false };
            }
            defaultUsed = true;
            return address;
        });
    }
    buildCustomerWritePayload(dto) {
        const customerType = dto.customerType ?? 'Company';
        const companyName = dto.companyName?.trim() || dto.company?.trim() || '';
        return {
            name: dto.name.trim(),
            surname: dto.surname?.trim() ?? '',
            customerType,
            companyName,
            taxNumber: dto.taxNumber?.trim() ?? '',
            email: dto.email.trim(),
            phone: dto.phone.trim(),
            secondaryPhone: dto.secondaryPhone?.trim() ?? '',
            company: companyName || dto.company.trim(),
            website: dto.website?.trim() ?? '',
            notes: dto.notes?.trim() ?? '',
            labels: this.normalizeLabels(dto.labels),
            defaultPaymentTerms: dto.defaultPaymentTerms?.trim() ?? '',
            addresses: this.normalizeAddresses(dto.addresses),
            status: dto.status,
        };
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
    ensureCanAccessCustomers(role) {
        if (!['Admin', 'Manager', 'Sales', 'Worker'].includes(role)) {
            throw new common_1.ForbiddenException('You do not have permission to access customers.');
        }
    }
    ensureCanWriteCustomers(role) {
        if (!['Admin', 'Manager', 'Sales'].includes(role)) {
            throw new common_1.ForbiddenException('You do not have permission to manage customers.');
        }
    }
    ensureCanModifyCustomer(currentUser, customer) {
        if (currentUser.role === 'Admin' || currentUser.role === 'Manager') {
            return;
        }
        if (currentUser.role === 'Sales') {
            return;
        }
        throw new common_1.ForbiddenException('You can only modify your own customers.');
    }
    async findAll(currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanViewModule)(currentUser, 'customers');
        this.ensureCanAccessCustomers(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        return this.customerModel.find({ companyId }).sort({ id: 1 }).lean();
    }
    async findLookup(currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        return this.customerModel
            .find({ companyId })
            .sort({ id: 1 })
            .select({
            id: 1,
            companyId: 1,
            name: 1,
            surname: 1,
            companyName: 1,
            company: 1,
            customerType: 1,
            status: 1,
            email: 1,
            phone: 1,
            labels: 1,
            addresses: 1,
        })
            .lean();
    }
    async create(createCustomerDto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'customers');
        this.ensureCanWriteCustomers(currentUser.role);
        const lastCustomer = await this.customerModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const nextId = await this.countersService.next('customers', lastCustomer?.id ?? 0);
        const newCustomer = new this.customerModel({
            id: nextId,
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            ...this.buildCustomerWritePayload(createCustomerDto),
            createdByUserId: currentUser.id,
        });
        return newCustomer.save();
    }
    async update(id, updateCustomerDto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'customers');
        this.ensureCanWriteCustomers(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const existingCustomer = await this.customerModel
            .findOne({ id, companyId })
            .lean();
        if (!existingCustomer) {
            throw new common_1.NotFoundException('Customer not found.');
        }
        this.ensureCanModifyCustomer(currentUser, existingCustomer);
        const updatedCustomer = await this.customerModel.findOneAndUpdate({ id, companyId }, {
            ...this.buildCustomerWritePayload(updateCustomerDto),
            createdByUserId: existingCustomer.createdByUserId,
        }, { returnDocument: 'after', runValidators: true });
        if (!updatedCustomer) {
            throw new common_1.NotFoundException('Customer not found.');
        }
        return updatedCustomer;
    }
    async remove(id, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'customers');
        this.ensureCanWriteCustomers(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const existingCustomer = await this.customerModel
            .findOne({ id, companyId })
            .lean();
        if (!existingCustomer) {
            throw new common_1.NotFoundException('Customer not found.');
        }
        this.ensureCanModifyCustomer(currentUser, existingCustomer);
        const deletedCustomer = await this.customerModel.findOneAndDelete({
            id,
            companyId,
        });
        if (!deletedCustomer) {
            throw new common_1.NotFoundException('Customer not found.');
        }
        return {
            message: 'Customer deleted successfully.',
        };
    }
};
exports.CustomersService = CustomersService;
exports.CustomersService = CustomersService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(customer_schema_1.Customer.name)),
    __param(1, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        counters_service_1.CountersService])
], CustomersService);
//# sourceMappingURL=customers.service.js.map