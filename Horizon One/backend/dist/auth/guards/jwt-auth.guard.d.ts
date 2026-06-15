import { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Model } from 'mongoose';
import { JwtService } from '../jwt.service';
import { User } from '../../users/schemas/user.schema';
import { Company } from '../../companies/schemas/company.schema';
export declare class JwtAuthGuard implements CanActivate {
    private readonly reflector;
    private readonly jwtService;
    private readonly userModel;
    private readonly companyModel;
    constructor(reflector: Reflector, jwtService: JwtService, userModel: Model<User>, companyModel: Model<Company>);
    canActivate(context: ExecutionContext): Promise<boolean>;
    private isCompanyUsable;
    private isWorkspaceSettingsRequest;
    private extractBearerToken;
}
