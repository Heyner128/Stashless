import { ChangeDetectionStrategy, Component, computed, CUSTOM_ELEMENTS_SCHEMA, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { combineLatest } from 'rxjs';
// Registers the <relative-time> custom element.
import '@github/relative-time-element';
import { InventoriesService } from '../../../service/inventories.service';
import { MovementPage, MovementReason } from '../../../model/movement';
import { SelectComponent } from '../../../ui/select/select.component';
import { DialogLayoutComponent } from '../../../ui/dialog-layout/dialog-layout.component';
import { SelectOption } from '../../../model/selectOption';
import { showErrorPage } from '../../../../shared/util/error-page';

/** An inventory's stock history: every quantity change, newest first. */
@Component({
  selector: 'app-inventory-history',
  imports: [DialogLayoutComponent, MatButtonModule, MatTableModule, SelectComponent],
  templateUrl: './inventory-history.component.html',
  styleUrl: './inventory-history.component.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InventoryHistoryComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly inventoriesService = inject(InventoriesService);

  readonly columns = ['createdAt', 'item', 'change', 'quantityAfter', 'reason', 'createdBy'];
  private readonly reasons: Record<MovementReason, string> = {
    STARTING: $localize`Starting stock`,
    RECEIVED: $localize`Received`,
    ADJUSTED: $localize`Adjusted`,
    REMOVED: $localize`Removed`,
  };

  inventoryId = '';
  inventoryName = signal('');
  heading = computed(() => $localize`History · ${this.inventoryName()}:name:`);
  /** The filter: "All items" first, then the items stocked today. */
  items = signal<{ uuid: string; name: string }[]>([]);
  sku = signal('');
  /** The filtered item's name, '' for all items. */
  skuName = computed(() => (this.sku() && this.items().find((item) => item.uuid === this.sku())?.name) || '');
  /** undefined while loading. */
  movements = signal<MovementPage | undefined>(undefined);

  ngOnInit(): void {
    combineLatest([this.route.paramMap, this.route.queryParamMap]).subscribe(([params, query]) => {
      const id = params.get('id') ?? '';
      if (id !== this.inventoryId) {
        this.inventoryId = id;
        this.loadInventory();
      }
      this.sku.set(query.get('sku') ?? '');
      this.movements.set(undefined);
      this.inventoriesService
        .getMovements(id, { sku: this.sku() || undefined, page: Number(query.get('page') ?? 0) })
        .subscribe({
          next: (page) => this.movements.set(page),
          error: (error) => showErrorPage(this.router, error),
        });
    });
  }

  reasonLabel(reason: MovementReason): string {
    return this.reasons[reason];
  }

  filter(option: SelectOption) {
    this.go({ sku: option.value || null, page: null });
  }

  showPage(page: number) {
    this.go({ page: page || null });
  }

  private go(queryParams: Record<string, unknown>) {
    this.router.navigate([], { relativeTo: this.route, queryParams, queryParamsHandling: 'merge' });
  }

  private loadInventory() {
    this.inventoriesService.getInventory(this.inventoryId).subscribe({
      next: (inventory) => this.inventoryName.set(inventory.name),
      error: (error) => showErrorPage(this.router, error),
    });
    this.inventoriesService.getInventoryItems(this.inventoryId).subscribe((items) =>
      this.items.set([
        { uuid: '', name: $localize`All items` },
        ...items.map((item) => ({ uuid: item.uuid, name: item.name })),
      ]),
    );
  }
}
