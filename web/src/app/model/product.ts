import type { User } from "../../shared/model/user";

export type Product = {
    id: string;
    name: string;
    description: string;
    brand: string;
    /** Number of variants; only in the product list. */
    variants?: number;
    /** Units on hand across every inventory; only in the product list. */
    onHand?: number;
    user: User;
    createdAt: Date;
    updatedAt: Date;
}