import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/schemas/user.schema';
import { GlobalSearchService } from './global-search.service';

@Controller('global-search')
export class GlobalSearchController {
  constructor(private readonly globalSearchService: GlobalSearchService) {}

  @Get()
  search(
    @CurrentUser() currentUser: User,
    @Query('q') query = '',
    @Query('module') module = 'all',
  ) {
    return this.globalSearchService.search(currentUser, query, module);
  }
}
