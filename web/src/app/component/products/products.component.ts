import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, OnInit, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
// Registers the <relative-time> custom element.
import '@github/relative-time-element';
import { Product } from '../../model/product';
import { ProductsService } from '../../service/products.service';

@Component({
  selector: "app-products",
  imports: [RouterLink, RouterOutlet, MatButtonModule, MatTableModule],
  templateUrl: "./products.component.html",
  styleUrl: "./products.component.scss",
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductsComponent implements OnInit {
  readonly columns = ["name", "description", "brand", "createdAt", "updatedAt"];
  /** undefined while loading. */
  products = signal<Product[] | undefined>(undefined);

  constructor(
    private readonly productsService: ProductsService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.productsService.getProducts().subscribe({
      next: (products) => this.products.set(products),
      error: () => {
        this.router.navigate(["/error"], {
          skipLocationChange: true,
        });
      },
    });
  }
}
