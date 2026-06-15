import { Controller, Get, Param, ParseIntPipe, Patch } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/schemas/user.schema';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  findForCurrentUser(@CurrentUser() currentUser: User) {
    return this.notificationsService.findForCurrentUser(String(currentUser.id));
  }

  @Get('unread-count')
  getUnreadCount(@CurrentUser() currentUser: User) {
    return this.notificationsService.getUnreadCount(String(currentUser.id));
  }

  @Patch(':id/read')
  markAsRead(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.notificationsService.markAsRead(id, String(currentUser.id));
  }

  @Patch(':id/unread')
  markAsUnread(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.notificationsService.markAsUnread(id, String(currentUser.id));
  }

  @Patch('mark-all-read')
  markAllAsRead(@CurrentUser() currentUser: User) {
    return this.notificationsService.markAllAsRead(String(currentUser.id));
  }
}
