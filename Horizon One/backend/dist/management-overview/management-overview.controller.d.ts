import { User } from '../users/schemas/user.schema';
import { ManagementOverviewService } from './management-overview.service';
export declare class ManagementOverviewController {
    private readonly managementOverviewService;
    constructor(managementOverviewService: ManagementOverviewService);
    getOverview(currentUser: User, period?: string): Promise<import("./management-overview.service").ManagementOverviewResponse>;
}
