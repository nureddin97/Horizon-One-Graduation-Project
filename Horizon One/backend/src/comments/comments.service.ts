import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  ActivityEntityType,
  ActivityLogService,
} from '../activity-log/activity-log.service';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import { EntityAccessService } from '../collaboration/entity-access.service';
import { CountersService } from '../counters/counters.service';
import { NotificationsService } from '../notifications/notifications.service';
import { User } from '../users/schemas/user.schema';
import { CreateCommentDto } from './dto/create-comment.dto';
import { Comment, CommentEntityType } from './schemas/comment.schema';

@Injectable()
export class CommentsService {
  constructor(
    @InjectModel(Comment.name)
    private readonly commentModel: Model<Comment>,
    private readonly countersService: CountersService,
    private readonly entityAccessService: EntityAccessService,
    private readonly notificationsService: NotificationsService,
    private readonly activityLogService: ActivityLogService,
  ) {}

  async findForEntity(
    currentUser: User,
    entityType: CommentEntityType,
    entityId: number,
  ) {
    await this.entityAccessService.ensureCanEdit(
      currentUser,
      entityType,
      entityId,
    );

    return this.commentModel
      .find({
        companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        entityType,
        entityId,
      })
      .sort({ createdAt: 1, id: 1 })
      .lean();
  }

  async create(currentUser: User, createCommentDto: CreateCommentDto) {
    const entityType = createCommentDto.entityType as CommentEntityType;
    const entityId = Number(createCommentDto.entityId);
    const message = createCommentDto.message.trim();

    if (!message) {
      throw new BadRequestException('Comment is required.');
    }

    await this.entityAccessService.ensureCanView(
      currentUser,
      entityType,
      entityId,
    );

    const lastComment = await this.commentModel
      .findOne()
      .sort({ id: -1 })
      .lean();
    const nextId = await this.countersService.next(
      'comments',
      lastComment?.id ?? 0,
    );
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const comment = await this.commentModel.create({
      id: nextId,
      companyId,
      entityType,
      entityId,
      message,
      createdByUserId: currentUser.id,
      createdByName: currentUser.name,
      createdAt: new Date().toISOString(),
      updatedAt: null,
      isEdited: false,
    });

    await this.activityLogService.createActivity({
      actorUserId: currentUser.id,
      actorName: currentUser.name,
      actionType: 'comment.added',
      title: 'Comment added',
      message: `${currentUser.name} added a comment.`,
      entityType: this.toActivityEntityType(entityType),
      entityId,
      companyId,
      metadata: { entityLabel: this.getEntityLabel(entityType) },
    });

    await this.notifyInterestedUsers(
      currentUser,
      entityType,
      entityId,
      `New comment on ${this.getEntityLabel(entityType)}`,
      `${currentUser.name} added a comment.`,
    );

    return comment;
  }

  async remove(currentUser: User, id: number) {
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const comment = await this.commentModel.findOne({ id, companyId }).lean();

    if (!comment) {
      throw new NotFoundException('Comment not found.');
    }

    await this.entityAccessService.ensureCanEdit(
      currentUser,
      comment.entityType,
      comment.entityId,
    );

    if (
      comment.createdByUserId !== currentUser.id &&
      !currentUser.isOwner &&
      !['Admin', 'Manager'].includes(currentUser.role)
    ) {
      throw new ForbiddenException('You cannot delete this comment.');
    }

    await this.commentModel.deleteOne({ id, companyId });
    await this.activityLogService.createActivity({
      actorUserId: currentUser.id,
      actorName: currentUser.name,
      actionType: 'comment.deleted',
      title: 'Comment deleted',
      message: `${currentUser.name} deleted a comment.`,
      entityType: this.toActivityEntityType(comment.entityType),
      entityId: comment.entityId,
      companyId,
      metadata: { entityLabel: this.getEntityLabel(comment.entityType) },
    });

    return { message: 'Comment deleted.' };
  }

  private async notifyInterestedUsers(
    currentUser: User,
    entityType: CommentEntityType,
    entityId: number,
    title: string,
    message: string,
  ): Promise<void> {
    const recipients = await this.entityAccessService.getNotificationRecipients(
      currentUser,
      entityType,
      entityId,
    );

    await this.notificationsService.createForRecipients(recipients, {
      actorUserId: currentUser.id,
      title,
      message,
      type: 'comment',
      relatedEntityType: entityType,
      relatedEntityId: entityId,
    });
  }

  private getEntityLabel(entityType: CommentEntityType): string {
    const labels: Record<CommentEntityType, string> = {
      order: 'order',
      productionJob: 'production job',
      task: 'task',
      item: 'item',
      supplier: 'supplier',
      purchaseOrder: 'purchase order',
      return: 'return',
      quotation: 'quotation',
      shipment: 'shipment',
      request: 'request',
    };

    return labels[entityType];
  }

  private toActivityEntityType(
    entityType: CommentEntityType,
  ): ActivityEntityType {
    return entityType === 'productionJob' ? 'productionJob' : entityType;
  }
}
