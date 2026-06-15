import {
  Injectable,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Notification } from './schemas/notification.schema';
import { User } from '../users/schemas/user.schema';
import { CountersService } from '../counters/counters.service';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';

export type CreateNotificationInput = {
  recipientUserId: number;
  title: string;
  message: string;
  type: string;
  relatedEntityType?: string | null;
  relatedEntityId?: number | null;
  actorUserId?: number | null;
};

@Injectable()
export class NotificationsService implements OnModuleInit {
  constructor(
    @InjectModel(Notification.name)
    private readonly notificationModel: Model<Notification>,
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    private readonly countersService: CountersService,
  ) {}

  async onModuleInit() {
    await this.notificationModel.updateMany(
      { isRead: { $exists: false } },
      { $set: { isRead: false } },
    );
  }

  async createNotification(input: CreateNotificationInput) {
    if (input.actorUserId === input.recipientUserId) {
      return null;
    }

    const recipient = await this.userModel
      .findOne({ id: input.recipientUserId, status: 'Active' })
      .lean();

    if (!recipient) {
      return null;
    }
    const actor = input.actorUserId
      ? await this.userModel.findOne({ id: input.actorUserId }).lean()
      : null;

    if (actor && actor.companyId !== recipient.companyId) {
      return null;
    }

    const lastNotification = await this.notificationModel
      .findOne()
      .sort({ id: -1 })
      .lean();
    const nextId = await this.countersService.next(
      'notifications',
      lastNotification?.id ?? 0,
    );

    const notification = new this.notificationModel({
      id: nextId,
      companyId: recipient.companyId ?? DEFAULT_COMPANY_ID,
      recipientUserId: input.recipientUserId,
      title: input.title,
      message: input.message,
      type: input.type,
      relatedEntityType: input.relatedEntityType ?? null,
      relatedEntityId: input.relatedEntityId ?? null,
      isRead: false,
      createdAt: new Date().toISOString(),
      actorUserId: input.actorUserId ?? null,
    });

    return notification.save();
  }

  async createForRecipients(
    recipientUserIds: Array<number | null | undefined>,
    input: Omit<CreateNotificationInput, 'recipientUserId'>,
  ) {
    const uniqueRecipientIds = Array.from(
      new Set(
        recipientUserIds.filter(
          (recipientUserId): recipientUserId is number =>
            typeof recipientUserId === 'number' && recipientUserId > 0,
        ),
      ),
    );

    for (const recipientUserId of uniqueRecipientIds) {
      await this.createNotification({
        ...input,
        recipientUserId,
      });
    }
  }

  async findForCurrentUser(currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);

    return this.notificationModel
      .find({
        companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        recipientUserId: currentUser.id,
      })
      .sort({ createdAt: -1, id: -1 })
      .lean();
  }

  async getUnreadCount(currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    const count = await this.notificationModel.countDocuments({
      recipientUserId: currentUser.id,
      companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
      isRead: false,
    });

    return { count };
  }

  async markAsRead(id: number, currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    const notification = await this.notificationModel.findOneAndUpdate(
      {
        id,
        recipientUserId: currentUser.id,
        companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
      },
      { isRead: true },
      { returnDocument: 'after' },
    );

    if (!notification) {
      throw new NotFoundException('Notification not found.');
    }

    return notification;
  }

  async markAsUnread(id: number, currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    const notification = await this.notificationModel.findOneAndUpdate(
      {
        id,
        recipientUserId: currentUser.id,
        companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
      },
      { isRead: false },
      { returnDocument: 'after' },
    );

    if (!notification) {
      throw new NotFoundException('Notification not found.');
    }

    return notification;
  }

  async markAllAsRead(currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);

    await this.notificationModel.updateMany(
      {
        recipientUserId: currentUser.id,
        companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        isRead: false,
      },
      {
        $set: {
          companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
          isRead: true,
        },
      },
    );

    return { message: 'All notifications marked as read.' };
  }

  private async getCurrentUserOrThrow(
    currentUserIdHeader: string,
  ): Promise<User> {
    const currentUserId = Number(currentUserIdHeader);

    if (!Number.isInteger(currentUserId) || currentUserId < 1) {
      throw new UnauthorizedException('No logged-in user found.');
    }

    const user = await this.userModel
      .findOne({ id: currentUserId, status: 'Active' })
      .lean();

    if (!user) {
      throw new UnauthorizedException(
        'Logged-in user was not found or is inactive.',
      );
    }

    return user;
  }
}
