import { User } from '../users/schemas/user.schema';
import { CreateSupplierMaterialLinkDto } from './dto/create-supplier-material-link.dto';
import { UpdateSupplierMaterialLinkDto } from './dto/update-supplier-material-link.dto';
import { SupplierMaterialLinksService } from './supplier-material-links.service';
export declare class SupplierMaterialLinksController {
    private readonly supplierMaterialLinksService;
    constructor(supplierMaterialLinksService: SupplierMaterialLinksService);
    findAll(currentUser: User, supplierId?: string, materialItemId?: string): Promise<import("./supplier-material-links.service").SupplierMaterialLinkView[]>;
    findForMaterial(materialItemId: number, currentUser: User): Promise<import("./supplier-material-links.service").SupplierMaterialLinkView[]>;
    findForSupplier(supplierId: number, currentUser: User): Promise<import("./supplier-material-links.service").SupplierMaterialLinkView[]>;
    create(currentUser: User, createDto: CreateSupplierMaterialLinkDto): Promise<import("./supplier-material-links.service").SupplierMaterialLinkView>;
    update(id: number, currentUser: User, updateDto: UpdateSupplierMaterialLinkDto): Promise<import("./supplier-material-links.service").SupplierMaterialLinkView>;
    remove(id: number, currentUser: User): Promise<{
        message: string;
    }>;
}
