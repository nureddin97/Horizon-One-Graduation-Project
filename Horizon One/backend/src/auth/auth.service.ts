import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CompaniesService } from '../companies/companies.service';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import { CountersService } from '../counters/counters.service';
import { User } from '../users/schemas/user.schema';
import { resolveAccessibility } from '../accessibility/accessibility.util';
import { SignupDto } from './dto/signup.dto';
import { JwtService } from './jwt.service';
import { PasswordService } from './password.service';

type UserWithPassword = User & { passwordHash?: string };
type SafeUser = Omit<User, 'passwordHash'>;

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    private readonly jwtService: JwtService,
    private readonly passwordService: PasswordService,
    private readonly companiesService: CompaniesService,
    private readonly countersService: CountersService,
  ) {}

  async login(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.userModel
      .findOne({ email: normalizedEmail })
      .select('+passwordHash')
      .lean<UserWithPassword>();

    if (!user) {
      throw new UnauthorizedException('Email or password is incorrect.');
    }

    if (user.status !== 'Active') {
      throw new ForbiddenException('Your account is inactive.');
    }

    const passwordMatches = await this.passwordService.verifyPassword(
      password,
      user.passwordHash,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException('Email or password is incorrect.');
    }

    const safeUser = this.toSafeUser({
      ...user,
      companyId: user.companyId ?? DEFAULT_COMPANY_ID,
    });
    const company = await this.companiesService.getCurrentCompany(safeUser);
    const token = this.jwtService.sign({
      sub: safeUser.id,
      email: safeUser.email,
      name: safeUser.name,
      role: safeUser.role,
      isOwner: !!safeUser.isOwner,
      companyId: safeUser.companyId ?? DEFAULT_COMPANY_ID,
    });

    return {
      accessToken: token,
      user: safeUser,
      company,
    };
  }

  async signup(signupDto: SignupDto) {
    const normalizedEmail = signupDto.email.trim().toLowerCase();

    if (signupDto.password !== signupDto.confirmPassword) {
      throw new ForbiddenException('Passwords do not match.');
    }

    const existingUser = await this.userModel
      .findOne({ email: normalizedEmail })
      .lean();

    if (existingUser) {
      throw new ForbiddenException('A user with this email already exists.');
    }

    const company = await this.companiesService.createForSignup(
      signupDto.companyName,
    );
    const lastUser = await this.userModel.findOne().sort({ id: -1 }).lean();
    const userId = await this.countersService.next('users', lastUser?.id ?? 0);
    const user = await this.userModel.create({
      id: userId,
      companyId: company.id,
      name: signupDto.adminName.trim(),
      email: normalizedEmail,
      role: 'Admin',
      isOwner: true,
      status: 'Active',
      passwordHash: await this.passwordService.hashPassword(signupDto.password),
    });

    await this.companiesService.setCreatedByUser(company.id, user.id);

    const safeUser = this.toSafeUser(user.toObject());
    const token = this.jwtService.sign({
      sub: safeUser.id,
      email: safeUser.email,
      name: safeUser.name,
      role: safeUser.role,
      isOwner: !!safeUser.isOwner,
      companyId: safeUser.companyId ?? DEFAULT_COMPANY_ID,
    });

    return {
      accessToken: token,
      user: safeUser,
      company: {
        ...company,
        createdByUserId: user.id,
      },
    };
  }

  async getProfile(user: User) {
    const safeUser = this.toSafeUser({
      ...user,
      companyId: user.companyId ?? DEFAULT_COMPANY_ID,
    });

    return {
      user: safeUser,
      company: await this.companiesService.getCurrentCompany(safeUser),
    };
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
}
