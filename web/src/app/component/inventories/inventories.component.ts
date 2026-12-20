import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { Inventory } from '../../model/inventory';
import { InventoriesService } from '../../service/inventories.service';
import { showErrorPage } from '../../../shared/util/error-page';

@Component({
  selector: "app-inventories",
  imports: [DecimalPipe, RouterLink, RouterOutlet, MatButtonModule, MatTableModule],
  templateUrl: "./inventories.component.html",
  styleUrl: "./inventories.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InventoriesComponent implements OnInit {
  readonly columns = ["name", "description", "itemCount", "onHand", "outOfStock"];
  /** undefined while loading. */
  inventories = signal<Inventory[] | undefined>(undefined);

  constructor(
    private readonly inventoriesService: InventoriesService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.inventoriesService.getInventories().subscribe({
      next: (inventories) => this.inventories.set(inventories),
      error: (error) => showErrorPage(this.router, error),
    });
  }
}
