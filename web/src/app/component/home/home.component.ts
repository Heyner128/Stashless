import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { tap } from 'rxjs';
import { Item, StockStatus } from '../../model/item';
import { InventoriesService } from '../../service/inventories.service';
import { SegmentedComponent } from '../../ui/segmented/segmented.component';
import { showErrorPage } from '../../../shared/util/error-page';

type Tab = 'all' | 'reorder' | 'out';

/** One item in one inventory. */
export interface StockEntry {
  item: Item;
  inventoryId: string;
  inventoryName: string;
}

const ORDER: Record<StockStatus, number> = { OUT: 0, LOW: 1, OK: 2 };

/** The home page: a list of every item, what needs buying first. */
@Component({
  selector: 'app-home',
  imports: [DecimalPipe, RouterLink, MatIconModule, MatTableModule, SegmentedComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  private readonly router = inject(Router);
  private readonly inventoriesService = inject(InventoriesService);

  // ponytail: all of a user's items in one call, sorted here; move to an API query past a few thousand items.
  readonly inventories = rxResource({
    stream: () => this.inventoriesService.getInventories().pipe(tap({ error: (error) => showErrorPage(this.router, error) })),
  });

  readonly tab = signal<Tab>('reorder');

  readonly entries = computed<StockEntry[] | undefined>(() =>
    this.inventories.hasValue()
      ? this.inventories
          .value()
          .flatMap((inventory) =>
            (inventory.items ?? []).map((item) => ({ item, inventoryId: inventory.id, inventoryName: inventory.name })),
          )
          .sort(
            (a, b) =>
              ORDER[a.item.status] - ORDER[b.item.status] ||
              ratio(a.item) - ratio(b.item) ||
              a.item.name.localeCompare(b.item.name),
          )
      : undefined,
  );

  readonly counts = computed(() => {
    const entries = this.entries() ?? [];
    return {
      all: entries.length,
      reorder: entries.filter((e) => e.item.status !== 'OK').length,
      out: entries.filter((e) => e.item.status === 'OUT').length,
    };
  });

  readonly tabs = computed(() => {
    const { all, reorder, out } = this.counts();
    return [
      { value: 'all' as Tab, label: $localize`All ${all}:count:` },
      { value: 'reorder' as Tab, label: $localize`Needs reorder ${reorder}:count:` },
      { value: 'out' as Tab, label: $localize`Out of stock ${out}:count:` },
    ];
  });

  readonly shown = computed(() => {
    const tab = this.tab();
    return (this.entries() ?? []).filter((e) => tab === 'all' || (tab === 'out' ? e.item.status === 'OUT' : e.item.status !== 'OK'));
  });

  readonly columns = ['item', 'inventory', 'stock'];

  variant(item: Item): string {
    return Object.values(item.options ?? {}).join(' / ');
  }
}

/** How far through its reorder point an item is; lowest first among equals. */
function ratio({ quantity, reorderPoint }: Item): number {
  return reorderPoint ? quantity / reorderPoint : Infinity;
}
