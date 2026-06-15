import { User } from '../users/schemas/user.schema';
import { GlobalSearchService } from './global-search.service';
export declare class GlobalSearchController {
    private readonly globalSearchService;
    constructor(globalSearchService: GlobalSearchService);
    search(currentUser: User, query?: string, module?: string): Promise<{
        query: string;
        minLength: number;
        limitPerModule: number;
        groups: {
            moduleKey: string;
            moduleLabel: string;
            results: {
                id: number;
                title: string;
                subtitle: string;
                status?: string;
                date?: string | null;
                route: string;
                entityType: string;
                matchedField?: string;
            }[];
        }[];
    }>;
}
