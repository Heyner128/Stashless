import type { Item } from "./item";
import type { User } from "../../shared/model/user";

export type Inventory = {
    id: string;
    name: string;
    description: string;
    items: Item[];
    itemCount: number;
    onHand: number;
    outOfStock: number;
    user: User;
    createdAt: Date;
    updatedAt: Date;
}
