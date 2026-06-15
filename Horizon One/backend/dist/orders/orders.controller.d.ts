import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { CancelOrderDto } from './dto/cancel-order.dto';
import { RecordOrderPaymentDto } from './dto/record-order-payment.dto';
import { User } from '../users/schemas/user.schema';
export declare class OrdersController {
    private readonly ordersService;
    constructor(ordersService: OrdersService);
    findAll(currentUser: User): Promise<(import("./schemas/order.schema").Order & {
        paidAmount: number;
        remainingAmount: number;
        paymentStatus: "Not paid" | "Partially paid" | "Paid";
        paymentHistory: import("../financial-records/schemas/financial-record.schema").FinancialRecord[];
        visibleStatus: "Pending" | "Ready to Ship" | "Completed" | "Cancelled" | "Shipped" | "Delivered" | "Pending Production" | "In Production" | "Production Done";
        productionStatus: "Pending" | "Completed" | "In Progress" | "None";
        shipmentStatus: string | null;
        hasActiveShipment: boolean;
        hasShipmentIssue: boolean;
        canMarkReadyToShip: boolean;
        canCreateShipment: boolean;
        canCompleteOrder: boolean;
    })[]>;
    getReopenCheck(id: number, currentUser: User): Promise<{
        requiresRequest: boolean;
        message: string;
    }>;
    create(currentUser: User, createOrderDto: CreateOrderDto): Promise<import("./schemas/order.schema").Order & {
        paidAmount: number;
        remainingAmount: number;
        paymentStatus: "Not paid" | "Partially paid" | "Paid";
        paymentHistory: import("../financial-records/schemas/financial-record.schema").FinancialRecord[];
        visibleStatus: "Pending" | "Ready to Ship" | "Completed" | "Cancelled" | "Shipped" | "Delivered" | "Pending Production" | "In Production" | "Production Done";
        productionStatus: "Pending" | "Completed" | "In Progress" | "None";
        shipmentStatus: string | null;
        hasActiveShipment: boolean;
        hasShipmentIssue: boolean;
        canMarkReadyToShip: boolean;
        canCreateShipment: boolean;
        canCompleteOrder: boolean;
    }>;
    update(id: number, currentUser: User, updateOrderDto: CreateOrderDto): Promise<import("./schemas/order.schema").Order & {
        paidAmount: number;
        remainingAmount: number;
        paymentStatus: "Not paid" | "Partially paid" | "Paid";
        paymentHistory: import("../financial-records/schemas/financial-record.schema").FinancialRecord[];
        visibleStatus: "Pending" | "Ready to Ship" | "Completed" | "Cancelled" | "Shipped" | "Delivered" | "Pending Production" | "In Production" | "Production Done";
        productionStatus: "Pending" | "Completed" | "In Progress" | "None";
        shipmentStatus: string | null;
        hasActiveShipment: boolean;
        hasShipmentIssue: boolean;
        canMarkReadyToShip: boolean;
        canCreateShipment: boolean;
        canCompleteOrder: boolean;
    }>;
    recordPayment(id: number, currentUser: User, recordOrderPaymentDto: RecordOrderPaymentDto): Promise<{
        message: string;
        order: import("./schemas/order.schema").Order & {
            paidAmount: number;
            remainingAmount: number;
            paymentStatus: "Not paid" | "Partially paid" | "Paid";
            paymentHistory: import("../financial-records/schemas/financial-record.schema").FinancialRecord[];
            visibleStatus: "Pending" | "Ready to Ship" | "Completed" | "Cancelled" | "Shipped" | "Delivered" | "Pending Production" | "In Production" | "Production Done";
            productionStatus: "Pending" | "Completed" | "In Progress" | "None";
            shipmentStatus: string | null;
            hasActiveShipment: boolean;
            hasShipmentIssue: boolean;
            canMarkReadyToShip: boolean;
            canCreateShipment: boolean;
            canCompleteOrder: boolean;
        };
        financialRecord: import("../financial-records/schemas/financial-record.schema").FinancialRecord;
    }>;
    cancelPayment(id: number, financialRecordId: number, currentUser: User): Promise<{
        message: string;
        order: import("./schemas/order.schema").Order & {
            paidAmount: number;
            remainingAmount: number;
            paymentStatus: "Not paid" | "Partially paid" | "Paid";
            paymentHistory: import("../financial-records/schemas/financial-record.schema").FinancialRecord[];
            visibleStatus: "Pending" | "Ready to Ship" | "Completed" | "Cancelled" | "Shipped" | "Delivered" | "Pending Production" | "In Production" | "Production Done";
            productionStatus: "Pending" | "Completed" | "In Progress" | "None";
            shipmentStatus: string | null;
            hasActiveShipment: boolean;
            hasShipmentIssue: boolean;
            canMarkReadyToShip: boolean;
            canCreateShipment: boolean;
            canCompleteOrder: boolean;
        };
        financialRecord: import("../financial-records/schemas/financial-record.schema").FinancialRecord;
    }>;
    markReadyToShip(id: number, currentUser: User): Promise<{
        message: string;
        order: import("./schemas/order.schema").Order & {
            paidAmount: number;
            remainingAmount: number;
            paymentStatus: "Not paid" | "Partially paid" | "Paid";
            paymentHistory: import("../financial-records/schemas/financial-record.schema").FinancialRecord[];
            visibleStatus: "Pending" | "Ready to Ship" | "Completed" | "Cancelled" | "Shipped" | "Delivered" | "Pending Production" | "In Production" | "Production Done";
            productionStatus: "Pending" | "Completed" | "In Progress" | "None";
            shipmentStatus: string | null;
            hasActiveShipment: boolean;
            hasShipmentIssue: boolean;
            canMarkReadyToShip: boolean;
            canCreateShipment: boolean;
            canCompleteOrder: boolean;
        };
    }>;
    completeOrder(id: number, currentUser: User): Promise<{
        message: string;
        order: import("./schemas/order.schema").Order & {
            paidAmount: number;
            remainingAmount: number;
            paymentStatus: "Not paid" | "Partially paid" | "Paid";
            paymentHistory: import("../financial-records/schemas/financial-record.schema").FinancialRecord[];
            visibleStatus: "Pending" | "Ready to Ship" | "Completed" | "Cancelled" | "Shipped" | "Delivered" | "Pending Production" | "In Production" | "Production Done";
            productionStatus: "Pending" | "Completed" | "In Progress" | "None";
            shipmentStatus: string | null;
            hasActiveShipment: boolean;
            hasShipmentIssue: boolean;
            canMarkReadyToShip: boolean;
            canCreateShipment: boolean;
            canCompleteOrder: boolean;
        };
    }>;
    cancelOrder(id: number, currentUser: User, cancelOrderDto: CancelOrderDto): Promise<{
        message: string;
        order: import("./schemas/order.schema").Order & {
            paidAmount: number;
            remainingAmount: number;
            paymentStatus: "Not paid" | "Partially paid" | "Paid";
            paymentHistory: import("../financial-records/schemas/financial-record.schema").FinancialRecord[];
            visibleStatus: "Pending" | "Ready to Ship" | "Completed" | "Cancelled" | "Shipped" | "Delivered" | "Pending Production" | "In Production" | "Production Done";
            productionStatus: "Pending" | "Completed" | "In Progress" | "None";
            shipmentStatus: string | null;
            hasActiveShipment: boolean;
            hasShipmentIssue: boolean;
            canMarkReadyToShip: boolean;
            canCreateShipment: boolean;
            canCompleteOrder: boolean;
        };
    }>;
    undoCancelOrder(id: number, currentUser: User): Promise<{
        message: string;
        order: import("./schemas/order.schema").Order & {
            paidAmount: number;
            remainingAmount: number;
            paymentStatus: "Not paid" | "Partially paid" | "Paid";
            paymentHistory: import("../financial-records/schemas/financial-record.schema").FinancialRecord[];
            visibleStatus: "Pending" | "Ready to Ship" | "Completed" | "Cancelled" | "Shipped" | "Delivered" | "Pending Production" | "In Production" | "Production Done";
            productionStatus: "Pending" | "Completed" | "In Progress" | "None";
            shipmentStatus: string | null;
            hasActiveShipment: boolean;
            hasShipmentIssue: boolean;
            canMarkReadyToShip: boolean;
            canCreateShipment: boolean;
            canCompleteOrder: boolean;
        };
    }>;
    remove(id: number, currentUser: User): Promise<{
        message: string;
    }>;
}
