import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';
import {
  DEFAULT_ITEM_UNIT,
  ITEM_UNIT_OPTIONS,
} from '../../items/item-unit.utils';
import {
  DEFAULT_CURRENCY,
  SUPPORTED_CURRENCIES,
} from '../../currency/currency.constants';

export type ProductDocument = HydratedDocument<Product>;

@Schema({ versionKey: false })
export class Product {
  @Prop({ required: true })
  id!: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  name!: string;

  @Prop({ default: '' })
  description!: string;

  @Prop({ required: true, default: 'Product' })
  itemType!: string;

  @Prop({ required: true })
  sku!: string;

  @Prop({ required: true })
  category!: string;

  @Prop({
    required: true,
    enum: ITEM_UNIT_OPTIONS,
    default: DEFAULT_ITEM_UNIT,
  })
  unit!: string;

  @Prop({ required: true })
  price!: number;

  @Prop({
    required: true,
    enum: SUPPORTED_CURRENCIES,
    default: DEFAULT_CURRENCY,
  })
  priceCurrency?: string;

  @Prop({ required: true })
  stock!: number;

  @Prop({ required: true, default: 5 })
  minimumStockLevel!: number;

  @Prop({ required: true })
  status!: string;

  @Prop({ default: '' })
  imageUrl?: string;
}

export const ProductSchema = SchemaFactory.createForClass(Product);
