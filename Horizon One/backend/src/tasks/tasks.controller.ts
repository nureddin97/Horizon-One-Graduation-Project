import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/schemas/user.schema';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  findAll(@CurrentUser() currentUser: User) {
    return this.tasksService.findAll(String(currentUser.id));
  }

  @Post()
  create(
    @CurrentUser() currentUser: User,
    @Body() createTaskDto: CreateTaskDto,
  ) {
    return this.tasksService.create(createTaskDto, String(currentUser.id));
  }

  @Get(':id/reopen-check')
  getReopenCheck(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.tasksService.getReopenCheck(id, String(currentUser.id));
  }

  @Post(':id/start')
  start(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.tasksService.processStatus(id, 'start', String(currentUser.id));
  }

  @Post(':id/complete')
  complete(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.tasksService.processStatus(id, 'complete', String(currentUser.id));
  }

  @Post(':id/undo-start')
  undoStart(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.tasksService.processStatus(id, 'undo-start', String(currentUser.id));
  }

  @Post(':id/reopen')
  reopen(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.tasksService.processStatus(id, 'reopen', String(currentUser.id));
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() updateTaskDto: CreateTaskDto,
  ) {
    return this.tasksService.update(id, updateTaskDto, String(currentUser.id));
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.tasksService.remove(id, String(currentUser.id));
  }
}
