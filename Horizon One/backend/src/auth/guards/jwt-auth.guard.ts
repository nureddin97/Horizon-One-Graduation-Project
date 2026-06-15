import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { IS_PUBLIC_ROUTE } from '../decorators/public.decorator';
import { JwtService } from '../jwt.service';
import { User } from '../../users/schemas/user.schema';
import { Company } from '../../companies/schemas/company.schema';
import {
  ACTIVE_COMPANY_STATUSES,
  DEFAULT_COMPANY_ID,
} from '../../companies/company.constants';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    @InjectModel(Company.name)
    private readonly companyModel: Model<Company>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      IS_PUBLIC_ROUTE,
      [context.getHandler(), context.getClass()],
    );

    if (isPublic) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<{ headers: Record<string, string>; user?: User }>();
    const token = this.extractBearerToken(request.headers.authorization);
    const payload = this.jwtService.verify(token);
    const user = await this.userModel
      .findOne({ id: payload.sub, status: 'Active' })
      .lean();

    if (!user) {
      throw new UnauthorizedException('Please log in to continue.');
    }

    const userWithCompany = {
      ...user,
      companyId: user.companyId ?? payload.companyId ?? DEFAULT_COMPANY_ID,
    };

    if (!user.companyId) {
      await this.userModel.updateOne(
        { id: user.id },
        { $set: { companyId: userWithCompany.companyId } },
      );
    }

    const company = await this.companyModel
      .findOne({ id: userWithCompany.companyId })
      .lean();

    if (!company) {
      throw new UnauthorizedException('Company not found.');
    }

    if (
      !this.isCompanyUsable(company) &&
      !this.isWorkspaceSettingsRequest(context)
    ) {
      throw new ForbiddenException(
        'This workspace is currently suspended. Please check company settings.',
      );
    }

    request.user = userWithCompany;
    return true;
  }

  private isCompanyUsable(company: Company): boolean {
    return (
      ACTIVE_COMPANY_STATUSES.includes(company.status) &&
      ACTIVE_COMPANY_STATUSES.includes(company.subscriptionStatus)
    );
  }

  private isWorkspaceSettingsRequest(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ url?: string }>();
    const url = request.url ?? '';

    return url.startsWith('/companies/current') || url.startsWith('/auth/me');
  }

  private extractBearerToken(authorizationHeader?: string): string {
    if (!authorizationHeader) {
      throw new UnauthorizedException('Please log in to continue.');
    }

    const [type, token] = authorizationHeader.split(' ');

    if (type !== 'Bearer' || !token) {
      throw new UnauthorizedException('Please log in to continue.');
    }

    return token;
  }
}
