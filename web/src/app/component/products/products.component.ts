import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { Product } from '../../model/product';
import { ProductsService } from '../../service/products.service';
import { showErrorPage } from '../../../shared/util/error-page';

@Component({
  selector: "app-products",
  imports: [DecimalPipe, RouterLink, RouterOutlet, MatButtonModule, MatTableModule],
  templateUrl: "./products.component.html",
  styleUrl: "./products.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductsComponent implements OnInit {
  readonly columns = ["name", "brand", "description", "variants", "onHand"];
  /** undefined while loading. */
  products = signal<Product[] | undefined>(undefined);

  constructor(
    private readonly productsService: ProductsService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.productsService.getProducts().subscribe({
      next: (products) => this.products.set(products),
      error: (error) => showErrorPage(this.router, error),
    });
  }
}
