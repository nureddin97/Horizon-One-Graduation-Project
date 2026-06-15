import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';

export type UserDocument = HydratedDocument<User>;

export class UserAssignedLocation {
  @Prop({ required: true })
  id: number;

  @Prop({ required: true })
  name: string;
}

export class UserAccessibilityEntry {
  @Prop({ required: true })
  moduleKey: string;

  @Prop({ required: true, default: 'viewer' })
  accessLevel: string;
}

@Schema({ versionKey: false })
export class User {
  @Prop({ required: true })
  id: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true, unique: true })
  email: string;

  @Prop({ required: true })
  role: string;

  @Prop({ required: true, default: false })
  isOwner?: boolean;

  @Prop({ required: true })
  status: string;

  @Prop({ type: [Number], default: [] })
  assignedLocationIds?: number[];

  @Prop({ type: [UserAssignedLocation], default: [] })
  assignedLocations?: UserAssignedLocation[];

  @Prop({ type: [UserAccessibilityEntry], default: [] })
  accessibility?: UserAccessibilityEntry[];

  @Prop({ required: true, select: false })
  passwordHash: string;
}

export const UserSchema = SchemaFactory.createForClass(User);
UserSchema.index(
  { companyId: 1, isOwner: 1 },
  { unique: true, partialFilterExpression: { isOwner: true } },
);
