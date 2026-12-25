import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthenticationService } from '../../shared/service/authentication.service';
import type { Product } from '../model/product';
import type { Sku } from '../model/sku';

/** What a form saves: the product and, when given, all its options and SKUs. */
export type ProductInput = {
  name: string;
  description: string;
  brand: string;
  options?: { name: string; values: string[] }[];
  skus?: Sku[];
};

@Injectable({ providedIn: 'root' })
export class ProductsService {
  private readonly http = inject(HttpClient);
  private readonly authentication = inject(AuthenticationService);

  private url(path: string) {
    return `${environment.apiBaseUrl}/users/${this.authentication.getUsername()}${path}`;
  }

  getProducts(): Observable<Product[]> {
    return this.http.get<Product[]>(this.url('/products'));
  }

  /** The product with its options and SKUs. */
  getProduct(id: string): Observable<Product> {
    return this.http.get<Product>(this.url(`/products/${id}`));
  }

  /** Creates the product with its options and SKUs in one request: all or nothing. */
  createProduct(product: ProductInput): Observable<Product> {
    return this.http.post<Product>(this.url('/products'), product);
  }

  /** Saves the product with its options and SKUs in one request: all or nothing. */
  updateProduct(id: string, product: ProductInput): Observable<Product> {
    return this.http.put<Product>(this.url(`/products/${id}`), product);
  }

  deleteProduct(id: string): Observable<unknown> {
    return this.http.delete(this.url(`/products/${id}`));
  }

  /** Every SKU of every product, to stock in an inventory. */
  getSkus(): Observable<Sku[]> {
    return this.http.get<Sku[]>(this.url('/skus'));
  }
}
