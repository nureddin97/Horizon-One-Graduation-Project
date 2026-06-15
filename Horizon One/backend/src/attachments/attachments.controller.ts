import {
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { existsSync, mkdirSync } from 'fs';
import { diskStorage } from 'multer';
import { extname } from 'path';
import type { Response } from 'express';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/schemas/user.schema';
import {
  AttachmentsService,
  MAX_ATTACHMENT_SIZE_BYTES,
  UploadedAttachmentFile,
  getUploadDirectory,
} from './attachments.service';
import type { CommentEntityType } from '../comments/schemas/comment.schema';

const uploadDirectory = getUploadDirectory();

if (!existsSync(uploadDirectory)) {
  mkdirSync(uploadDirectory, { recursive: true });
}

@Controller('attachments')
export class AttachmentsController {
  constructor(private readonly attachmentsService: AttachmentsService) {}

  @Get()
  findForEntity(
    @CurrentUser() currentUser: User,
    @Query('entityType') entityType: CommentEntityType,
    @Query('entityId', ParseIntPipe) entityId: number,
  ) {
    return this.attachmentsService.findForEntity(
      currentUser,
      entityType,
      entityId,
    );
  }

  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: uploadDirectory,
        filename: (
          _request: unknown,
          file: Pick<UploadedAttachmentFile, 'originalname'>,
          callback: (error: Error | null, filename: string) => void,
        ) => {
          const extension = extname(file.originalname).toLowerCase();
          const safeName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;
          callback(null, safeName);
        },
      }),
      limits: { fileSize: MAX_ATTACHMENT_SIZE_BYTES },
      fileFilter: (
        _request: unknown,
        file: Pick<UploadedAttachmentFile, 'mimetype'>,
        callback: (error: Error | null, acceptFile: boolean) => void,
      ) => {
        void file;
        callback(null, true);
      },
    }),
  )
  create(
    @CurrentUser() currentUser: User,
    @UploadedFile() file: UploadedAttachmentFile | undefined,
    @Query('entityType') entityType: CommentEntityType,
    @Query('entityId', ParseIntPipe) entityId: number,
    @Query('description') description?: string,
    @Query('isProof') isProof?: string,
  ) {
    return this.attachmentsService.create(
      currentUser,
      { entityType, entityId, description, isProof: isProof === 'true' },
      file,
    );
  }

  @Get(':id/download')
  async download(
    @CurrentUser() currentUser: User,
    @Param('id', ParseIntPipe) id: number,
    @Res() response: Response,
  ) {
    const attachment = await this.attachmentsService.getDownload(
      currentUser,
      id,
    );

    return response.download(attachment.storagePath, attachment.originalName);
  }

  @Delete(':id')
  remove(
    @CurrentUser() currentUser: User,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.attachmentsService.remove(currentUser, id);
  }
}
