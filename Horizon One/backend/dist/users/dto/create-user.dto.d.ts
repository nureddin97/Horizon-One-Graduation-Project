export declare class UserAccessibilityDto {
    moduleKey: string;
    accessLevel: string;
}
export declare class CreateUserDto {
    name: string;
    email: string;
    role: string;
    status: string;
    password?: string;
    assignedLocationIds?: number[];
    accessibility?: UserAccessibilityDto[];
}
