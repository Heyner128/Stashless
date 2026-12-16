import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, OnInit, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
// Registers the <relative-time> custom element.
import '@github/relative-time-element';
import { Inventory } from '../../model/inventory';
import { InventoriesService } from '../../service/inventories.service';

@Component({
  selector: "app-inventories",
  imports: [RouterLink, RouterOutlet, MatButtonModule, MatTableModule],
  templateUrl: "./inventories.component.html",
  styleUrl: "./inventories.component.scss",
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InventoriesComponent implements OnInit {
  readonly columns = ["name", "description", "createdAt", "updatedAt"];
  /** undefined while loading. */
  inventories = signal<Inventory[] | undefined>(undefined);

  constructor(
    private readonly inventoriesService: InventoriesService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.inventoriesService.getInventories().subscribe({
      next: (inventories) => this.inventories.set(inventories),
      error: () => {
        this.router.navigate(["/error"], {
          skipLocationChange: true,
        });
      },
    });
  }
}
