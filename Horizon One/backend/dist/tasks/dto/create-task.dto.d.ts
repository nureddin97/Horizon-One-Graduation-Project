export declare class CreateTaskDto {
    title: string;
    description: string;
    assignedUserId: number;
    assignedByUserId: number;
    dueDate: string;
    status: string;
    priority: string;
    orderId?: number | null;
    productionJobId?: number | null;
    locationId?: number | null;
}
