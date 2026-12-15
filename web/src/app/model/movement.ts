export type MovementReason = 'STARTING' | 'RECEIVED' | 'ADJUSTED' | 'REMOVED';

/** One change to an item's quantity in an inventory. */
export type Movement = {
  id: string;
  skuId: string;
  skuName: string;
  change: number;
  quantityAfter: number;
  reason: MovementReason;
  createdBy: string;
  createdAt: string;
};

/** A page of movements, newest first. */
export type MovementPage = {
  items: Movement[];
  page: number;
  totalPages: number;
};
