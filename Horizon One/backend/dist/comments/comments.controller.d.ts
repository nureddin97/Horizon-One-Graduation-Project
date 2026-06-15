import { User } from '../users/schemas/user.schema';
import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import type { CommentEntityType } from './schemas/comment.schema';
export declare class CommentsController {
    private readonly commentsService;
    constructor(commentsService: CommentsService);
    findForEntity(currentUser: User, entityType: CommentEntityType, entityId: number): Promise<(import("./schemas/comment.schema").Comment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    create(currentUser: User, createCommentDto: CreateCommentDto): Promise<import("mongoose").Document<unknown, {}, import("./schemas/comment.schema").Comment, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/comment.schema").Comment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    remove(currentUser: User, id: number): Promise<{
        message: string;
    }>;
}
