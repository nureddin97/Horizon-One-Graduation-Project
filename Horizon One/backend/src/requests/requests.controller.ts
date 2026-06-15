import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CreateRequestDto } from './dto/create-request.dto';
import { ResolveRequestDto } from './dto/resolve-request.dto';
import { RequestsService } from './requests.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/schemas/user.schema';

@Controller('requests')
export class RequestsController {
  constructor(private readonly requestsService: RequestsService) {}

  @Post()
  create(
    @CurrentUser() currentUser: User,
    @Body() createRequestDto: CreateRequestDto,
  ) {
    return this.requestsService.create(
      createRequestDto,
      String(currentUser.id),
    );
  }

  @Get('sent')
  findSent(@CurrentUser() currentUser: User) {
    return this.requestsService.findSent(String(currentUser.id));
  }

  @Get('received')
  findReceived(@CurrentUser() currentUser: User) {
    return this.requestsService.findReceived(String(currentUser.id));
  }

  @Get('received/pending-count')
  getPendingReceivedCount(@CurrentUser() currentUser: User) {
    return this.requestsService.getPendingReceivedCount(String(currentUser.id));
  }

  @Get('related/:entityType/:entityId')
  findRelated(
    @Param('entityType') entityType: string,
    @Param('entityId', ParseIntPipe) entityId: number,
    @CurrentUser() currentUser: User,
    @Query('limit') limit?: string,
  ) {
    return this.requestsService.findRelated(
      entityType,
      entityId,
      String(currentUser.id),
      limit ? Number(limit) : undefined,
    );
  }

  @Get(':id/authorized-forward-targets')
  getAuthorizedForwardTargets(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.requestsService.getAuthorizedForwardTargets(
      id,
      String(currentUser.id),
    );
  }

  @Patch(':id/forward')
  forward(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() body: { targetUserId?: number; note?: string },
  ) {
    return this.requestsService.forward(
      id,
      body,
      String(currentUser.id),
    );
  }

  @Patch(':id/approve')
  approve(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() resolveRequestDto: ResolveRequestDto,
  ) {
    return this.requestsService.approve(
      id,
      resolveRequestDto,
      String(currentUser.id),
    );
  }

  @Patch(':id/reject')
  reject(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() resolveRequestDto: ResolveRequestDto,
  ) {
    return this.requestsService.reject(
      id,
      resolveRequestDto,
      String(currentUser.id),
    );
  }
}
