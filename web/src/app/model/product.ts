import type { User } from "../../shared/model/user";
import type { Option } from "./option";
import type { Sku } from "./sku";

export type Product = {
    id: string;
    name: string;
    description: string;
    brand: string;
    /** Number of variants; only in the product list. */
    variants?: number;
    /** Units on hand across every inventory; only in the product list. */
    onHand?: number;
    /** Only for one product. */
    options?: Option[];
    /** Only for one product. */
    skus?: Sku[];
    user: User;
    createdAt: Date;
    updatedAt: Date;
}