import { CreateRequestDto } from './dto/create-request.dto';
import { ResolveRequestDto } from './dto/resolve-request.dto';
import { RequestsService } from './requests.service';
import { User } from '../users/schemas/user.schema';
export declare class RequestsController {
    private readonly requestsService;
    constructor(requestsService: RequestsService);
    create(currentUser: User, createRequestDto: CreateRequestDto): Promise<import("mongoose").Document<unknown, {}, import("./schemas/request.schema").AppRequest, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/request.schema").AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    findSent(currentUser: User): Promise<(import("./schemas/request.schema").AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    findReceived(currentUser: User): Promise<(import("./schemas/request.schema").AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    getPendingReceivedCount(currentUser: User): Promise<{
        count: number;
    }>;
    findRelated(entityType: string, entityId: number, currentUser: User, limit?: string): Promise<(import("./schemas/request.schema").AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    getAuthorizedForwardTargets(id: number, currentUser: User): Promise<{
        id: number;
        name: string;
        role: string;
        reason: string;
    }[]>;
    forward(id: number, currentUser: User, body: {
        targetUserId?: number;
        note?: string;
    }): Promise<import("mongoose").Document<unknown, {}, import("./schemas/request.schema").AppRequest, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/request.schema").AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    approve(id: number, currentUser: User, resolveRequestDto: ResolveRequestDto): Promise<import("mongoose").Document<unknown, {}, import("./schemas/request.schema").AppRequest, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/request.schema").AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    reject(id: number, currentUser: User, resolveRequestDto: ResolveRequestDto): Promise<import("mongoose").Document<unknown, {}, import("./schemas/request.schema").AppRequest, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/request.schema").AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
}
