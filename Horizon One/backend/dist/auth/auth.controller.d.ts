import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { SignupDto } from './dto/signup.dto';
import { User } from '../users/schemas/user.schema';
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    login(loginDto: LoginDto): Promise<{
        accessToken: string;
        user: {
            name: string;
            email: string;
            status: string;
            id: number;
            companyId?: number | undefined;
            role: string;
            isOwner?: boolean | undefined;
            assignedLocationIds?: number[] | undefined;
            assignedLocations?: import("../users/schemas/user.schema").UserAssignedLocation[] | undefined;
            accessibility?: import("../users/schemas/user.schema").UserAccessibilityEntry[] | undefined;
        };
        company: import("../companies/schemas/company.schema").Company;
    }>;
    signup(signupDto: SignupDto): Promise<{
        accessToken: string;
        user: {
            name: string;
            email: string;
            status: string;
            id: number;
            companyId?: number | undefined;
            role: string;
            isOwner?: boolean | undefined;
            assignedLocationIds?: number[] | undefined;
            assignedLocations?: import("../users/schemas/user.schema").UserAssignedLocation[] | undefined;
            accessibility?: import("../users/schemas/user.schema").UserAccessibilityEntry[] | undefined;
        };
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
    getProfile(currentUser: User): Promise<{
        user: {
            name: string;
            email: string;
            status: string;
            id: number;
            companyId?: number | undefined;
            role: string;
            isOwner?: boolean | undefined;
            assignedLocationIds?: number[] | undefined;
            assignedLocations?: import("../users/schemas/user.schema").UserAssignedLocation[] | undefined;
            accessibility?: import("../users/schemas/user.schema").UserAccessibilityEntry[] | undefined;
        };
        company: import("../companies/schemas/company.schema").Company;
    }>;
}
