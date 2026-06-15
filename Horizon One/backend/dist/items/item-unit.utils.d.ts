export declare const ITEM_UNIT_OPTIONS: readonly ["pcs", "kg", "g", "m", "cm", "L", "mL", "box", "pack"];
export type ItemUnit = (typeof ITEM_UNIT_OPTIONS)[number];
export declare const DEFAULT_ITEM_UNIT: ItemUnit;
export declare function isItemUnit(value: unknown): value is ItemUnit;
export declare function normalizeItemUnit(value: unknown): ItemUnit;
export declare function isWholeQuantityUnit(value: unknown): boolean;
export declare function roundQuantityForUnit(value: number, unit: unknown): number;
export declare function isValidQuantityForUnit(value: number, unit: unknown): boolean;
export declare function getQuantityValidationMessage(unit: unknown): string;
