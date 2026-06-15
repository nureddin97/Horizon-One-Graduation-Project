import { User } from '../users/schemas/user.schema';
import { CreateMaterialRequirementDto } from './dto/create-material-requirement.dto';
import { MaterialRequirementsService } from './material-requirements.service';
export declare class MaterialRequirementsController {
    private readonly materialRequirementsService;
    constructor(materialRequirementsService: MaterialRequirementsService);
    findAllForProduct(productItemId: number, currentUser: User): Promise<import("./material-requirements.service").MaterialRequirementView[]>;
    create(productItemId: number, currentUser: User, createMaterialRequirementDto: CreateMaterialRequirementDto): Promise<import("./material-requirements.service").MaterialRequirementView>;
    update(productItemId: number, requirementId: number, currentUser: User, updateMaterialRequirementDto: CreateMaterialRequirementDto): Promise<import("./material-requirements.service").MaterialRequirementView>;
    remove(productItemId: number, requirementId: number, currentUser: User): Promise<{
        message: string;
    }>;
}
