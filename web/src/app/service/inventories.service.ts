import { HttpClient, HttpResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { AuthenticationService } from '../../shared/service/authentication.service';
import { environment } from '../../environments/environment';
import { map, Observable, switchMap } from 'rxjs';
import type { Inventory } from '../model/inventory';
import { Item, NewItem } from '../model/item';
import type { MovementPage } from '../model/movement';

@Injectable({
  providedIn: "root",
})
export class InventoriesService {
  constructor(
    private readonly httpClient: HttpClient,
    private readonly authenticationService: AuthenticationService
  ) {}

  getInventories(): Observable<Inventory[]> {
    return this.httpClient.get<Inventory[]>(
      `${
        environment.apiBaseUrl
      }/users/${this.authenticationService.getUsername()}/inventory`,
      {
        observe: "response",
      }
    ).pipe(
      map((response: HttpResponse<Inventory[]>) => {
        return response.body || [];
      })
    );
  }

  getInventory(uuid: string): Observable<Inventory> {
    return this.httpClient.get<Inventory>(
      `${
        environment.apiBaseUrl
      }/users/${this.authenticationService.getUsername()}/inventory/${uuid}`,
      {
        observe: "response",
      }
    ).pipe(
      map((response: HttpResponse<Inventory>) => {
        return response.body || {} as Inventory;
      })
    );
  }

  createInventory(inventory: {
    name: string,
    description?: string
  }): Observable<Inventory> {
    return this.httpClient.post<Inventory>(
      `${
        environment.apiBaseUrl
      }/users/${this.authenticationService.getUsername()}/inventory`,
      inventory,
      {
        observe: "response",
      }
    ).pipe(
      map((response: HttpResponse<Inventory>) => {
        return response.body || {} as Inventory;
      })
    );
  }

  updateInventory(
    uuid: string,
    inventory: {
      name: string,
      description?: string
    }  
  ): Observable<Inventory> {
    return this.httpClient.put<Inventory>(
      `${
        environment.apiBaseUrl
      }/users/${this.authenticationService.getUsername()}/inventory/${uuid}`,
      inventory,
      {
        observe: "response",
      }
    ).pipe(
      map((response: HttpResponse<Inventory>) => {
        return response.body || {} as Inventory;
      })
    );
  }

  deleteInventory(
    uuid: string
  ): Observable<{}> {
    return this.httpClient.delete<{}>(
      `${
        environment.apiBaseUrl
      }/users/${this.authenticationService.getUsername()}/inventory/${uuid}`,
      {
        observe: "response",
      }
    ).pipe(
      map(() => ({})),
    );
  }

  /** The inventory's stock history, newest first; only one item's when `sku` is given. */
  getMovements(inventoryUuid: string, query: { sku?: string; page?: number } = {}): Observable<MovementPage> {
    const params: Record<string, string | number> = { page: query.page ?? 0 };
    if (query.sku) params['sku'] = query.sku;
    return this.httpClient.get<MovementPage>(
      `${environment.apiBaseUrl}/users/${this.authenticationService.getUsername()}/inventory/${inventoryUuid}/movements`,
      { params },
    );
  }

  getInventoryItems(inventoryUuid: string): Observable<Item[]> {
    return this.httpClient.get<Item[]>(
      `${environment.apiBaseUrl}/users/${this.authenticationService.getUsername()}/inventory/${inventoryUuid}/item`,
      {
        observe: "response",
      }
    ).pipe(
      map((response: HttpResponse<Item[]>) => {
        return response.body || [] as Item[];
      })
    );
  }

  createInventoryItem(
    inventoryUuid: string,
    newInventoryItem: NewItem
  ) {
    return this.httpClient
      .post<Item>(
        `${
          environment.apiBaseUrl
        }/users/${this.authenticationService.getUsername()}/inventory/${inventoryUuid}/item`,
        newInventoryItem,
        {
          observe: "response",
        }
      )
      .pipe(
        map((response: HttpResponse<Item>) => {
          return response.body || ({} as Item);
        })
      );
  }

  updateInventoryItem(
    inventoryUuid: string,
    item: Item
  ): Observable<Item> {
    return this.httpClient.put<Item>(
      `${environment.apiBaseUrl}/users/${this.authenticationService.getUsername()}/inventory/${inventoryUuid}/item/${item.uuid}`,
      item,
      {
        observe: "response",
      }
    ).pipe(
      map((response: HttpResponse<Item>) => {
        return response.body || ({} as Item);
      })
    );
  }

  deleteInventoryItem(
    inventoryUuid: string,
    itemUuid: string
  ): Observable<{}> {
    return this.httpClient.delete<{}>(
      `${environment.apiBaseUrl}/users/${this.authenticationService.getUsername()}/inventory/${inventoryUuid}/item/${itemUuid}`,
      {
        observe: "response",
      }
    ).pipe(
      map(() => ({}))
    )
  }
}
