import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ActivityLogService } from './activity-log.service';
import type { ActivityEntityType } from './activity-log.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/schemas/user.schema';

@Controller('activity-log')
export class ActivityLogController {
  constructor(private readonly activityLogService: ActivityLogService) {}

  @Get()
  findRecent(
    @CurrentUser() currentUser: User,
    @Query('entityType') entityType?: ActivityEntityType | 'all',
    @Query('since') since?: string,
    @Query('limit') limit?: string,
  ) {
    return this.activityLogService.findRecent(String(currentUser.id), {
      entityType,
      since,
      limit: limit == null ? undefined : Number(limit),
    });
  }

  @Get('summary')
  getSummary(@CurrentUser() currentUser: User) {
    return this.activityLogService.getSummary(String(currentUser.id));
  }

  @Get('entity/:entityType/:entityId')
  findForEntity(
    @CurrentUser() currentUser: User,
    @Param('entityType') entityType: ActivityEntityType,
    @Param('entityId', ParseIntPipe) entityId: number,
    @Query('limit') limit?: string,
  ) {
    return this.activityLogService.findForEntity(
      String(currentUser.id),
      entityType,
      entityId,
      limit == null ? undefined : Number(limit),
    );
  }
}
