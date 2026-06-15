import { Model } from 'mongoose';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { Product } from '../products/schemas/product.schema';
import { Supplier } from '../suppliers/schemas/supplier.schema';
import { User } from '../users/schemas/user.schema';
import { CreateSupplierMaterialLinkDto } from './dto/create-supplier-material-link.dto';
import { UpdateSupplierMaterialLinkDto } from './dto/update-supplier-material-link.dto';
import { SupplierMaterialLink, SupplierMaterialLinkDocument } from './schemas/supplier-material-link.schema';
import { CountersService } from '../counters/counters.service';
export type SupplierMaterialLinkView = SupplierMaterialLink & {
    supplierName: string;
    supplierStatus: string;
    materialName: string;
    materialSku: string;
    materialUnit: string;
};
export declare class SupplierMaterialLinksService {
    private readonly linkModel;
    private readonly supplierModel;
    private readonly itemModel;
    private readonly activityLogService;
    private readonly countersService;
    constructor(linkModel: Model<SupplierMaterialLinkDocument>, supplierModel: Model<Supplier>, itemModel: Model<Product>, activityLogService: ActivityLogService, countersService: CountersService);
    private ensureCanAccess;
    private ensureCanManage;
    private normalizeOptionalText;
    private normalizeOptionalNumber;
    private getSupplierOrThrow;
    private getMaterialOrThrow;
    private unsetPreferredForMaterial;
    private ensureNoDuplicate;
    private enrichLinks;
    findAll(currentUser: User, filters?: {
        supplierId?: number;
        materialItemId?: number;
    }): Promise<SupplierMaterialLinkView[]>;
    findForMaterial(materialItemId: number, currentUser: User): Promise<SupplierMaterialLinkView[]>;
    findForSupplier(supplierId: number, currentUser: User): Promise<SupplierMaterialLinkView[]>;
    create(createDto: CreateSupplierMaterialLinkDto, currentUser: User): Promise<SupplierMaterialLinkView>;
    update(id: number, updateDto: UpdateSupplierMaterialLinkDto, currentUser: User): Promise<SupplierMaterialLinkView>;
    remove(id: number, currentUser: User): Promise<{
        message: string;
    }>;
    getLinksForMaterial(materialItemId: number, companyId?: number): Promise<SupplierMaterialLinkView[]>;
    getLinksForSupplier(supplierId: number, companyId?: number): Promise<SupplierMaterialLinkView[]>;
    getSupplierOptionsByMaterialIds(materialItemIds: number[], companyId?: number): Promise<Map<number, SupplierMaterialLinkView[]>>;
    private isDuplicateKeyError;
}
