import { Model } from 'mongoose';
import { CompaniesService } from '../companies/companies.service';
import { CountersService } from '../counters/counters.service';
import { User } from '../users/schemas/user.schema';
import { SignupDto } from './dto/signup.dto';
import { JwtService } from './jwt.service';
import { PasswordService } from './password.service';
type SafeUser = Omit<User, 'passwordHash'>;
export declare class AuthService {
    private readonly userModel;
    private readonly jwtService;
    private readonly passwordService;
    private readonly companiesService;
    private readonly countersService;
    constructor(userModel: Model<User>, jwtService: JwtService, passwordService: PasswordService, companiesService: CompaniesService, countersService: CountersService);
    login(email: string, password: string): Promise<{
        accessToken: string;
        user: SafeUser;
        company: import("../companies/schemas/company.schema").Company;
    }>;
    signup(signupDto: SignupDto): Promise<{
        accessToken: string;
        user: SafeUser;
        company: {
            createdByUserId: number;
            id: number;
            name: string;
            slug: string;
            baseCurrency?: string;
            status: string;
            subscriptionPlan: string;
            subscriptionStatus: string;
            trialEndsAt: string | null;
            subscriptionEndsAt: string | null;
            createdAt: string;
            settings: Record<string, unknown>;
        };
    }>;
    getProfile(user: User): Promise<{
        user: SafeUser;
        company: import("../companies/schemas/company.schema").Company;
    }>;
    private toSafeUser;
}
export {};
