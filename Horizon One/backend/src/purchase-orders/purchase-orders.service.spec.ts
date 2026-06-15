import { BadRequestException } from '@nestjs/common';
import { PurchaseOrdersService } from './purchase-orders.service';

function leanResult<T>(value: T) {
  return {
    lean: jest.fn().mockResolvedValue(value),
  };
}

function selectLeanResult<T>(value: T) {
  return {
    select: jest.fn().mockReturnValue({
      lean: jest.fn().mockResolvedValue(value),
    }),
  };
}

describe('PurchaseOrdersService', () => {
  const currentUser = {
    id: 1,
    companyId: 1,
    name: 'Osama Admin',
    email: 'admin@example.com',
    role: 'Admin',
    status: 'Active',
  };
  const purchaseOrder = {
    id: 7,
    purchaseOrderNumber: 'PO-007',
    supplierId: 2,
    supplierName: 'Atlas Textiles',
    status: 'Ordered',
    orderDate: '2026-05-01',
    expectedDate: '2026-05-05',
    notes: '',
    createdByUserId: 1,
    totalAmount: 120,
    receivedAt: null,
    lineItems: [
      {
        materialItemId: 10,
        materialName: 'Wood Board',
        sku: 'MAT-010',
        materialUnit: 'pcs',
        quantity: 10,
        receivedQuantity: 2,
        unitPrice: 12,
        lineTotal: 120,
      },
    ],
  };
  const material = {
    id: 10,
    name: 'Wood Board',
    itemType: 'Material',
    sku: 'MAT-010',
    unit: 'pcs',
    stock: 13,
    status: 'Active',
    save: jest.fn().mockResolvedValue(undefined),
  };

  function createService(overrides: Record<string, unknown> = {}) {
    const purchaseOrderModel = {
      findOne: jest.fn().mockReturnValue(leanResult(purchaseOrder)),
      findOneAndUpdate: jest.fn().mockImplementation(
        (_query: unknown, update: { $set: Partial<typeof purchaseOrder> }) =>
          Promise.resolve({
            ...purchaseOrder,
            ...update.$set,
          }),
      ),
      findOneAndDelete: jest.fn(),
      updateMany: jest.fn(),
      updateOne: jest.fn(),
      countDocuments: jest.fn(),
      insertMany: jest.fn(),
      find: jest.fn(),
    };
    const supplierModel = {};
    const itemModel = {
      find: jest.fn().mockReturnValue(leanResult([material])),
      findOne: jest.fn().mockResolvedValue(material),
      findOneAndUpdate: jest.fn().mockResolvedValue(material),
      updateOne: jest.fn().mockResolvedValue({}),
    };
    const userModel = {
      findOne: jest.fn().mockReturnValue(leanResult(currentUser)),
      find: jest.fn().mockReturnValue(selectLeanResult([{ id: 1 }])),
    };
    const supplierMaterialLinkModel = {
      find: jest.fn().mockReturnValue(leanResult([])),
    };
    const notificationsService = {
      createForRecipients: jest.fn().mockResolvedValue(undefined),
    };
    const activityLogService = {
      createActivity: jest.fn().mockResolvedValue(undefined),
    };
    const inventoryMovementsService = {
      createMovement: jest.fn().mockResolvedValue({ id: 101 }),
      removeMovementsByIds: jest.fn().mockResolvedValue(undefined),
    };
    const stockLocationsService = {
      getLocationOrDefault: jest.fn().mockResolvedValue({
        id: 301,
        name: 'Main Warehouse',
      }),
      adjustStockBalance: jest.fn().mockImplementation(
        ({ quantityChange }: { quantityChange: number }) =>
        Promise.resolve({
          item: material,
          location: { id: 301, name: 'Main Warehouse' },
          aggregateStockBefore: quantityChange > 0 ? 13 : 16,
          aggregateStockAfter: quantityChange > 0 ? 16 : 13,
          locationStockBefore: quantityChange > 0 ? 13 : 16,
          locationStockAfter: quantityChange > 0 ? 16 : 13,
        }),
      ),
    };
    const exchangeRatesService = {
      convertToBase: jest.fn().mockImplementation(
        (
          _companyId: number,
          amount: number,
          currency = 'TRY',
        ) =>
          Promise.resolve({
            currency,
            baseCurrency: 'TRY',
            amount,
            baseCurrencyAmount: amount,
            exchangeRateUsed: 1,
            rateMissing: false,
          }),
      ),
    };
    const financialRecordsService = {
      upsertFromPurchaseOrder: jest.fn().mockResolvedValue(undefined),
    };
    const countersService = {
      next: jest.fn().mockResolvedValue(8),
    };

    const deps = {
      purchaseOrderModel,
      supplierModel,
      itemModel,
      userModel,
      supplierMaterialLinkModel,
      notificationsService,
      activityLogService,
      inventoryMovementsService,
      countersService,
      stockLocationsService,
      exchangeRatesService,
      financialRecordsService,
      ...overrides,
    };

    type ServiceDependencies = ConstructorParameters<typeof PurchaseOrdersService>;

    const service = new PurchaseOrdersService(
      deps.purchaseOrderModel as ServiceDependencies[0],
      deps.supplierModel as ServiceDependencies[1],
      deps.itemModel as ServiceDependencies[2],
      deps.userModel as ServiceDependencies[3],
      deps.supplierMaterialLinkModel as ServiceDependencies[4],
      deps.notificationsService as ServiceDependencies[5],
      deps.activityLogService as ServiceDependencies[6],
      deps.inventoryMovementsService as ServiceDependencies[7],
      deps.countersService as ServiceDependencies[8],
      deps.stockLocationsService as ServiceDependencies[9],
      deps.exchangeRatesService as ServiceDependencies[10],
      deps.financialRecordsService as ServiceDependencies[11],
    );

    return { service, deps };
  }

  it('receives a selected partial quantity and keeps the purchase order open', async () => {
    const { service, deps } = createService();

    const result = await service.receive(
      purchaseOrder.id,
      {
        lineItems: [{ materialItemId: 10, quantityReceived: 3 }],
      },
      String(currentUser.id),
    );

    expect(result.purchaseOrder.status).toBe('Partially Received');
    expect(result.purchaseOrder.lineItems[0].receivedQuantity).toBe(5);
    expect(deps.stockLocationsService.adjustStockBalance).toHaveBeenCalledWith(
      expect.objectContaining({
        companyId: 1,
        itemId: 10,
        locationId: 301,
        quantityChange: 3,
      }),
    );
    expect(deps.inventoryMovementsService.createMovement).toHaveBeenCalledWith(
      expect.objectContaining({
        itemId: 10,
        movementType: 'Purchase Received',
        quantityChange: 3,
        relatedEntityType: 'purchaseOrder',
      }),
    );
  });

  it('blocks duplicate receipt lines that exceed the remaining quantity', async () => {
    const { service, deps } = createService();

    await expect(
      service.receive(
        purchaseOrder.id,
        {
          lineItems: [
            { materialItemId: 10, quantityReceived: 5 },
            { materialItemId: 10, quantityReceived: 4 },
          ],
        },
        String(currentUser.id),
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(deps.itemModel.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('rolls back stock and stock history if final receive save fails', async () => {
    const purchaseOrderModel = {
      findOne: jest.fn().mockReturnValue(leanResult(purchaseOrder)),
      findOneAndUpdate: jest.fn().mockRejectedValue(new Error('save failed')),
    };
    const { service, deps } = createService({ purchaseOrderModel });

    await expect(
      service.receive(
        purchaseOrder.id,
        {
          lineItems: [{ materialItemId: 10, quantityReceived: 3 }],
        },
        String(currentUser.id),
      ),
    ).rejects.toThrow('save failed');

    expect(deps.stockLocationsService.adjustStockBalance).toHaveBeenCalledWith(
      expect.objectContaining({
        companyId: 1,
        itemId: 10,
        locationId: 301,
        quantityChange: -3,
      }),
    );
    expect(
      deps.inventoryMovementsService.removeMovementsByIds,
    ).toHaveBeenCalledWith([101]);
  });
});
