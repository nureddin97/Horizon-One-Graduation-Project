import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from './schemas/user.schema';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  findAll(@CurrentUser() currentUser: User) {
    return this.usersService.findAll(String(currentUser.id));
  }

  @Get('lookup')
  findLookup(@CurrentUser() currentUser: User) {
    return this.usersService.findLookup(String(currentUser.id));
  }

  @Post()
  create(
    @CurrentUser() currentUser: User,
    @Body() createUserDto: CreateUserDto,
  ) {
    return this.usersService.create(createUserDto, String(currentUser.id));
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() updateUserDto: CreateUserDto,
  ) {
    return this.usersService.update(id, updateUserDto, String(currentUser.id));
  }

  @Patch(':id/accessibility')
  updateAccessibility(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() body: { accessibility?: Array<{ moduleKey: string; accessLevel: string }> },
  ) {
    return this.usersService.updateAccessibility(
      id,
      body.accessibility as any,
      String(currentUser.id),
    );
  }

  @Post(':id/accessibility/reset')
  resetAccessibility(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.usersService.resetAccessibility(id, String(currentUser.id));
  }

  @Patch(':id/deactivate')
  deactivate(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() body?: { password?: string },
  ) {
    return this.usersService.deactivate(id, String(currentUser.id), body?.password);
  }

  @Patch(':id/activate')
  activate(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() body?: { password?: string },
  ) {
    return this.usersService.activate(id, String(currentUser.id), body?.password);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.usersService.remove(id, String(currentUser.id));
  }
}
