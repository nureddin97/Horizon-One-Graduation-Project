import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/schemas/user.schema';
import { ManagementOverviewService } from './management-overview.service';

@Controller('management-overview')
export class ManagementOverviewController {
  constructor(
    private readonly managementOverviewService: ManagementOverviewService,
  ) {}

  @Get()
  getOverview(
    @CurrentUser() currentUser: User,
    @Query('period') period?: string,
  ) {
    return this.managementOverviewService.getOverview(
      String(currentUser.id),
      period,
    );
  }
}
