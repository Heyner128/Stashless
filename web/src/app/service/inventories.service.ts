import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthenticationService } from '../../shared/service/authentication.service';
import type { Inventory } from '../model/inventory';
import type { ItemInput } from '../model/item';
import type { MovementPage } from '../model/movement';

/** What a form saves: the inventory and, when given, every item it holds (missing ones are removed). */
export type InventoryInput = { name: string; description?: string; items?: ItemInput[] };

@Injectable({ providedIn: 'root' })
export class InventoriesService {
  private readonly http = inject(HttpClient);
  private readonly authentication = inject(AuthenticationService);

  private url(path = '') {
    return `${environment.apiBaseUrl}/users/${this.authentication.getUsername()}/inventory${path}`;
  }

  getInventories(): Observable<Inventory[]> {
    return this.http.get<Inventory[]>(this.url());
  }

  getInventory(id: string): Observable<Inventory> {
    return this.http.get<Inventory>(this.url(`/${id}`));
  }

  /** Creates the inventory with its items in one request: all or nothing. */
  createInventory(inventory: InventoryInput): Observable<Inventory> {
    return this.http.post<Inventory>(this.url(), inventory);
  }

  /** Saves the inventory with its items in one request: all or nothing. */
  updateInventory(id: string, inventory: InventoryInput): Observable<Inventory> {
    return this.http.put<Inventory>(this.url(`/${id}`), inventory);
  }

  deleteInventory(id: string): Observable<unknown> {
    return this.http.delete(this.url(`/${id}`));
  }

  /** The inventory's stock history, newest first; only one item's when `sku` is given. */
  getMovements(id: string, query: { sku?: string; page?: number } = {}): Observable<MovementPage> {
    const params: Record<string, string | number> = { page: query.page ?? 0 };
    if (query.sku) params['sku'] = query.sku;
    return this.http.get<MovementPage>(this.url(`/${id}/movements`), { params });
  }
}
