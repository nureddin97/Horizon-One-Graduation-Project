import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { User, UserSchema } from './schemas/user.schema';
import { PasswordService } from '../auth/password.service';
import { CountersModule } from '../counters/counters.module';
import {
  StockLocation,
  StockLocationSchema,
} from '../stock-locations/schemas/stock-location.schema';
import { Company, CompanySchema } from '../companies/schemas/company.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: StockLocation.name, schema: StockLocationSchema },
      { name: Company.name, schema: CompanySchema },
    ]),
    CountersModule,
  ],
  controllers: [UsersController],
  providers: [UsersService, PasswordService],
})
export class UsersModule {}
