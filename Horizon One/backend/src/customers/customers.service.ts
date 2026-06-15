import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { Customer, CustomerAddress } from './schemas/customer.schema';
import { User } from '../users/schemas/user.schema';
import { CountersService } from '../counters/counters.service';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import {
  assertCanEditModule,
  assertCanViewModule,
} from '../accessibility/accessibility.util';

@Injectable()
export class CustomersService implements OnModuleInit {
  constructor(
    @InjectModel(Customer.name)
    private readonly customerModel: Model<Customer>,
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    private readonly countersService: CountersService,
  ) {}

  async onModuleInit() {
    const count = await this.customerModel.countDocuments();

    if (count === 0) {
      await this.customerModel.insertMany([
        {
          id: 1,
          companyId: DEFAULT_COMPANY_ID,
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
          companyId: DEFAULT_COMPANY_ID,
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
          companyId: DEFAULT_COMPANY_ID,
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

    const defaultOwner =
      (await this.userModel
        .findOne({ role: 'Sales' })
        .sort({ id: 1 })
        .lean()) ??
      (await this.userModel.findOne({ role: 'Admin' }).sort({ id: 1 }).lean());

    if (defaultOwner) {
      await this.customerModel.updateMany(
        {
          $or: [
            { createdByUserId: { $exists: false } },
            { createdByUserId: null },
          ],
        },
        { $set: { createdByUserId: defaultOwner.id } },
      );
    }

    await this.customerModel.updateMany(
      { customerType: { $exists: false } },
      { $set: { customerType: 'Company', labels: [], addresses: [] } },
    );
  }

  private normalizeLabels(labels?: string[]): string[] {
    return Array.from(
      new Set(
        (labels ?? [])
          .map((label) => label.trim())
          .filter((label) => label.length > 0),
      ),
    ).slice(0, 12);
  }

  private normalizeAddresses(addresses?: CustomerAddress[]): CustomerAddress[] {
    const normalized = (addresses ?? [])
      .map((address, index) => {
        const line = (address.address || address.addressLine || '').trim();
        const state = (
          address.state ||
          address.stateProvince ||
          address.city ||
          ''
        ).trim();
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

  private buildCustomerWritePayload(dto: CreateCustomerDto) {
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
      addresses: this.normalizeAddresses(dto.addresses as CustomerAddress[]),
      status: dto.status,
    };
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

  private ensureCanAccessCustomers(role: string): void {
    if (!['Admin', 'Manager', 'Sales', 'Worker'].includes(role)) {
      throw new ForbiddenException(
        'You do not have permission to access customers.',
      );
    }
  }

  private ensureCanWriteCustomers(role: string): void {
    if (!['Admin', 'Manager', 'Sales'].includes(role)) {
      throw new ForbiddenException(
        'You do not have permission to manage customers.',
      );
    }
  }

  private ensureCanModifyCustomer(currentUser: User, customer: Customer): void {
    if (currentUser.role === 'Admin' || currentUser.role === 'Manager') {
      return;
    }

    if (currentUser.role === 'Sales') {
      return;
    }

    throw new ForbiddenException('You can only modify your own customers.');
  }

  async findAll(currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanViewModule(currentUser, 'customers');
    this.ensureCanAccessCustomers(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;

    return this.customerModel.find({ companyId }).sort({ id: 1 }).lean();
  }

  async findLookup(currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;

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

  async create(
    createCustomerDto: CreateCustomerDto,
    currentUserIdHeader: string,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'customers');
    this.ensureCanWriteCustomers(currentUser.role);

    const lastCustomer = await this.customerModel
      .findOne()
      .sort({ id: -1 })
      .lean();
    const nextId = await this.countersService.next(
      'customers',
      lastCustomer?.id ?? 0,
    );

    const newCustomer = new this.customerModel({
      id: nextId,
      companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
      ...this.buildCustomerWritePayload(createCustomerDto),
      createdByUserId: currentUser.id,
    });

    return newCustomer.save();
  }

  async update(
    id: number,
    updateCustomerDto: CreateCustomerDto,
    currentUserIdHeader: string,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'customers');
    this.ensureCanWriteCustomers(currentUser.role);

    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const existingCustomer = await this.customerModel
      .findOne({ id, companyId })
      .lean();

    if (!existingCustomer) {
      throw new NotFoundException('Customer not found.');
    }

    this.ensureCanModifyCustomer(currentUser, existingCustomer);

    const updatedCustomer = await this.customerModel.findOneAndUpdate(
      { id, companyId },
      {
        ...this.buildCustomerWritePayload(updateCustomerDto),
        createdByUserId: existingCustomer.createdByUserId,
      },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updatedCustomer) {
      throw new NotFoundException('Customer not found.');
    }

    return updatedCustomer;
  }

  async remove(id: number, currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'customers');
    this.ensureCanWriteCustomers(currentUser.role);

    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const existingCustomer = await this.customerModel
      .findOne({ id, companyId })
      .lean();

    if (!existingCustomer) {
      throw new NotFoundException('Customer not found.');
    }

    this.ensureCanModifyCustomer(currentUser, existingCustomer);

    const deletedCustomer = await this.customerModel.findOneAndDelete({
      id,
      companyId,
    });

    if (!deletedCustomer) {
      throw new NotFoundException('Customer not found.');
    }

    return {
      message: 'Customer deleted successfully.',
    };
  }
}
