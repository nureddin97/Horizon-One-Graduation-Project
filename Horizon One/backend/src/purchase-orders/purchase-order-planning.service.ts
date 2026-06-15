import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PurchaseOrder } from './schemas/purchase-order.schema';
import { Product } from '../products/schemas/product.schema';
import {
  SupplierMaterialLinksService,
  SupplierMaterialLinkView,
} from '../supplier-material-links/supplier-material-links.service';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';

export type IncomingPurchaseOrderLineSummary = {
  purchaseOrderId: number;
  purchaseOrderNumber: string;
  supplierId: number;
  supplierName: string;
  status: string;
  orderDate: string;
  expectedDate: string;
  remainingQuantity: number;
};

export type IncomingMaterialSummary = {
  incomingQuantity: number;
  openPurchaseOrders: IncomingPurchaseOrderLineSummary[];
};

export type PurchaseSuggestion = {
  materialItemId: number;
  suggestedQuantity: number;
  quantityNeeded: number;
  quantityStillNeeded: number;
  incomingQuantity: number;
  currentStock: number;
  expectedStock: number;
  minimumStockLevel: number;
  shortageQuantity: number;
  minimumOrderQuantity: number | null;
  preferredSupplier: SupplierMaterialLinkView | null;
  supplierOptions: SupplierMaterialLinkView[];
  message: string;
};

@Injectable()
export class PurchaseOrderPlanningService {
  constructor(
    @InjectModel(PurchaseOrder.name)
    private readonly purchaseOrderModel: Model<PurchaseOrder>,
    @InjectModel(Product.name)
    private readonly itemModel: Model<Product>,
    private readonly supplierMaterialLinksService: SupplierMaterialLinksService,
  ) {}

  private roundQuantity(value: number): number {
    return Math.round(value * 10000) / 10000;
  }

  async getIncomingSummaryByMaterialIds(
    materialItemIds: number[],
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<Map<number, IncomingMaterialSummary>> {
    const uniqueMaterialIds = Array.from(
      new Set(
        materialItemIds.filter(
          (materialItemId) =>
            Number.isInteger(materialItemId) && materialItemId > 0,
        ),
      ),
    );

    if (uniqueMaterialIds.length === 0) {
      return new Map();
    }

    const purchaseOrders = await this.purchaseOrderModel
      .find({
        companyId,
        status: { $in: ['Ordered', 'Partially Received'] },
        'lineItems.materialItemId': { $in: uniqueMaterialIds },
      })
      .sort({ id: -1 })
      .lean();

    const incomingByMaterialId = new Map<number, IncomingMaterialSummary>();

    for (const purchaseOrder of purchaseOrders) {
      for (const lineItem of purchaseOrder.lineItems) {
        if (!uniqueMaterialIds.includes(lineItem.materialItemId)) {
          continue;
        }

        const remainingQuantity = this.roundQuantity(
          Math.max(
            Number(lineItem.quantity ?? 0) -
              Number(lineItem.receivedQuantity ?? 0),
            0,
          ),
        );

        if (remainingQuantity <= 0) {
          continue;
        }

        const currentSummary = incomingByMaterialId.get(
          lineItem.materialItemId,
        ) ?? {
          incomingQuantity: 0,
          openPurchaseOrders: [],
        };

        currentSummary.incomingQuantity = this.roundQuantity(
          currentSummary.incomingQuantity + remainingQuantity,
        );
        currentSummary.openPurchaseOrders.push({
          purchaseOrderId: purchaseOrder.id,
          purchaseOrderNumber: purchaseOrder.purchaseOrderNumber,
          supplierId: purchaseOrder.supplierId,
          supplierName: purchaseOrder.supplierName,
          status: purchaseOrder.status,
          orderDate: purchaseOrder.orderDate,
          expectedDate: purchaseOrder.expectedDate ?? '',
          remainingQuantity,
        });

        incomingByMaterialId.set(lineItem.materialItemId, currentSummary);
      }
    }

    return incomingByMaterialId;
  }

  async getPurchaseSuggestionsForMaterialIds(
    materialItemIds: number[],
    companyId = DEFAULT_COMPANY_ID,
    shortageByMaterialId = new Map<number, number>(),
  ): Promise<Map<number, PurchaseSuggestion>> {
    const uniqueMaterialIds = Array.from(
      new Set(
        materialItemIds.filter(
          (materialItemId) =>
            Number.isInteger(materialItemId) && materialItemId > 0,
        ),
      ),
    );

    if (uniqueMaterialIds.length === 0) {
      return new Map();
    }

    const [materials, incomingByMaterialId, suppliersByMaterialId] =
      await Promise.all([
        this.itemModel
          .find({
            companyId,
            id: { $in: uniqueMaterialIds },
            itemType: 'Material',
          })
          .lean(),
        this.getIncomingSummaryByMaterialIds(uniqueMaterialIds, companyId),
        this.supplierMaterialLinksService.getSupplierOptionsByMaterialIds(
          uniqueMaterialIds,
          companyId,
        ),
      ]);
    const suggestionsByMaterialId = new Map<number, PurchaseSuggestion>();

    for (const material of materials) {
      const incomingQuantity =
        incomingByMaterialId.get(material.id)?.incomingQuantity ?? 0;
      const supplierOptions = suppliersByMaterialId.get(material.id) ?? [];
      const preferredSupplier =
        supplierOptions.find((link) => link.preferredSupplier) ?? null;
      const shortageQuantity = this.roundQuantity(
        Math.max(shortageByMaterialId.get(material.id) ?? 0, 0),
      );
      const minimumStockGap = this.roundQuantity(
        Math.max(
          Number(material.minimumStockLevel ?? 0) - Number(material.stock ?? 0),
          0,
        ),
      );
      const quantityNeeded = this.roundQuantity(
        Math.max(shortageQuantity, minimumStockGap),
      );
      const quantityStillNeeded = this.roundQuantity(
        Math.max(quantityNeeded - incomingQuantity, 0),
      );
      const minimumOrderQuantity =
        preferredSupplier?.minimumOrderQuantity != null
          ? Number(preferredSupplier.minimumOrderQuantity)
          : null;
      const suggestedQuantity =
        quantityStillNeeded > 0 && minimumOrderQuantity != null
          ? this.roundQuantity(
              Math.max(quantityStillNeeded, minimumOrderQuantity),
            )
          : quantityStillNeeded;
      const expectedStock = this.roundQuantity(
        Number(material.stock ?? 0) + incomingQuantity,
      );

      suggestionsByMaterialId.set(material.id, {
        materialItemId: material.id,
        suggestedQuantity,
        quantityNeeded,
        quantityStillNeeded,
        incomingQuantity,
        currentStock: this.roundQuantity(Number(material.stock ?? 0)),
        expectedStock,
        minimumStockLevel: this.roundQuantity(
          Number(material.minimumStockLevel ?? 0),
        ),
        shortageQuantity,
        minimumOrderQuantity,
        preferredSupplier,
        supplierOptions,
        message: this.getSuggestionMessage(
          quantityNeeded,
          quantityStillNeeded,
          suggestedQuantity,
          material.unit,
        ),
      });
    }

    return suggestionsByMaterialId;
  }

  private getSuggestionMessage(
    quantityNeeded: number,
    quantityStillNeeded: number,
    suggestedQuantity: number,
    unit: string,
  ): string {
    if (quantityNeeded <= 0) {
      return 'Stock is above the minimum level.';
    }

    if (quantityStillNeeded <= 0) {
      return 'Enough is already on the way.';
    }

    if (suggestedQuantity > quantityStillNeeded) {
      return `More purchasing is needed. Suggested quantity includes the minimum order quantity: ${suggestedQuantity} ${unit}.`;
    }

    return `More purchasing is needed. Suggested quantity to buy: ${suggestedQuantity} ${unit}.`;
  }
}
