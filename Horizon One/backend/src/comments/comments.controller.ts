import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/schemas/user.schema';
import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import type { CommentEntityType } from './schemas/comment.schema';

@Controller('comments')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Get()
  findForEntity(
    @CurrentUser() currentUser: User,
    @Query('entityType') entityType: CommentEntityType,
    @Query('entityId', ParseIntPipe) entityId: number,
  ) {
    return this.commentsService.findForEntity(
      currentUser,
      entityType,
      entityId,
    );
  }

  @Post()
  create(
    @CurrentUser() currentUser: User,
    @Body() createCommentDto: CreateCommentDto,
  ) {
    return this.commentsService.create(currentUser, createCommentDto);
  }

  @Delete(':id')
  remove(
    @CurrentUser() currentUser: User,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.commentsService.remove(currentUser, id);
  }
}
