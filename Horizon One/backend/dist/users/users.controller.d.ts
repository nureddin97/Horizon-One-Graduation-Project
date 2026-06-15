import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { User } from './schemas/user.schema';
export declare class UsersController {
    private readonly usersService;
    constructor(usersService: UsersService);
    findAll(currentUser: User): Promise<{
        name: string;
        status: string;
        id: number;
        companyId?: number | undefined;
        role: string;
        isOwner?: boolean | undefined;
        assignedLocationIds?: number[] | undefined;
        assignedLocations?: import("./schemas/user.schema").UserAssignedLocation[] | undefined;
    }[]>;
    findLookup(currentUser: User): Promise<{
        name: string;
        status: string;
        id: number;
        companyId?: number | undefined;
        role: string;
        isOwner?: boolean | undefined;
        assignedLocationIds?: number[] | undefined;
        assignedLocations?: import("./schemas/user.schema").UserAssignedLocation[] | undefined;
    }[]>;
    create(currentUser: User, createUserDto: CreateUserDto): Promise<{
        name: string;
        email: string;
        status: string;
        id: number;
        companyId?: number | undefined;
        role: string;
        isOwner?: boolean | undefined;
        assignedLocationIds?: number[] | undefined;
        assignedLocations?: import("./schemas/user.schema").UserAssignedLocation[] | undefined;
        accessibility?: import("./schemas/user.schema").UserAccessibilityEntry[] | undefined;
    }>;
    update(id: number, currentUser: User, updateUserDto: CreateUserDto): Promise<{
        name: string;
        email: string;
        status: string;
        id: number;
        companyId?: number | undefined;
        role: string;
        isOwner?: boolean | undefined;
        assignedLocationIds?: number[] | undefined;
        assignedLocations?: import("./schemas/user.schema").UserAssignedLocation[] | undefined;
        accessibility?: import("./schemas/user.schema").UserAccessibilityEntry[] | undefined;
    }>;
    updateAccessibility(id: number, currentUser: User, body: {
        accessibility?: Array<{
            moduleKey: string;
            accessLevel: string;
        }>;
    }): Promise<{
        name: string;
        email: string;
        status: string;
        id: number;
        companyId?: number | undefined;
        role: string;
        isOwner?: boolean | undefined;
        assignedLocationIds?: number[] | undefined;
        assignedLocations?: import("./schemas/user.schema").UserAssignedLocation[] | undefined;
        accessibility?: import("./schemas/user.schema").UserAccessibilityEntry[] | undefined;
    }>;
    resetAccessibility(id: number, currentUser: User): Promise<{
        name: string;
        email: string;
        status: string;
        id: number;
        companyId?: number | undefined;
        role: string;
        isOwner?: boolean | undefined;
        assignedLocationIds?: number[] | undefined;
        assignedLocations?: import("./schemas/user.schema").UserAssignedLocation[] | undefined;
        accessibility?: import("./schemas/user.schema").UserAccessibilityEntry[] | undefined;
    }>;
    deactivate(id: number, currentUser: User, body?: {
        password?: string;
    }): Promise<{
        name: string;
        email: string;
        status: string;
        id: number;
        companyId?: number | undefined;
        role: string;
        isOwner?: boolean | undefined;
        assignedLocationIds?: number[] | undefined;
        assignedLocations?: import("./schemas/user.schema").UserAssignedLocation[] | undefined;
        accessibility?: import("./schemas/user.schema").UserAccessibilityEntry[] | undefined;
    }>;
    activate(id: number, currentUser: User, body?: {
        password?: string;
    }): Promise<{
        name: string;
        email: string;
        status: string;
        id: number;
        companyId?: number | undefined;
        role: string;
        isOwner?: boolean | undefined;
        assignedLocationIds?: number[] | undefined;
        assignedLocations?: import("./schemas/user.schema").UserAssignedLocation[] | undefined;
        accessibility?: import("./schemas/user.schema").UserAccessibilityEntry[] | undefined;
    }>;
    remove(id: number, currentUser: User): Promise<void>;
}
