import { afterNextRender, ChangeDetectionStrategy, Component, computed, ElementRef, inject, Injector, input, model, OnInit, output, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { SelectComponent } from '../../../ui/select/select.component';
import { DisclosureRowComponent } from '../../../ui/disclosure-row/disclosure-row.component';
import { StepperComponent } from '../../../ui/stepper/stepper.component';
import { SelectOption } from '../../../model/selectOption';
import { Item } from '../../../model/item';
import { Sku } from '../../../model/sku';

let nextId = 0;

/** An item while it's edited: a new one has no SKU until one is picked. */
export type ItemRow = Partial<Item> & { quantity: number };

/** "White / M" */
export const variantOf = (options?: Record<string, string>) => Object.values(options ?? {}).join(' / ');

/** One item of an inventory form: its SKU (picked once), quantity and reorder point. */
@Component({
  selector: 'app-item-form',
  imports: [SelectComponent, DisclosureRowComponent, StepperComponent, RouterLink, MatButtonModule, MatInputModule],
  templateUrl: './item-form.component.html',
  styleUrl: './item-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.item--open]': 'open()' },
})
export class ItemFormComponent implements OnInit {
  /** Prefix for this item's element ids: one inventory form holds several items. */
  readonly id = `item-${nextId++}`;
  private readonly route = inject(ActivatedRoute);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  item = model.required<ItemRow>();
  /** The SKUs this item can pick: the catalog's, less those other items already hold. */
  skus = input<Sku[]>([]);
  /** The inventory, for the link to this item's history. */
  inventoryId = input<string>();
  /** Asks the inventory form to remove this item. */
  remove = output<void>();

  /** Opened to show everything but the quantity; a new item starts open. */
  open = signal(false);
  readonly newItemLabel = $localize`New item`;
  /** Saved items keep their SKU; only a new one picks it. */
  saved = computed(() => !!this.item().status);
  variant = computed(() => variantOf(this.item().options));
  choices = computed(() =>
    this.skus().map((sku) => ({
      id: sku.id,
      label: [sku.productName, variantOf(sku.options), sku.name].filter(Boolean).join(' · '),
    })),
  );

  ngOnInit(): void {
    if (!this.saved()) this.open.set(true);
    // Opened from the home page (?item=<SKU id>): show this item.
    if (this.saved() && this.route.snapshot.queryParamMap.get('item') === this.item().skuId) {
      this.open.set(true);
      afterNextRender(() => this.host.nativeElement.scrollIntoView?.({ block: 'center' }), { injector: this.injector });
    }
  }

  setQuantity(quantity: number | undefined) {
    this.item.update((item) => ({ ...item, quantity: quantity ?? 0 }));
  }

  selectSku({ value }: SelectOption) {
    const sku = this.skus().find((s) => s.id === value);
    if (!sku) return;
    this.item.update((item) => ({ ...item, skuId: sku.id, name: sku.name, options: sku.options, productUuid: sku.productUuid }));
  }

  /** An empty field clears the reorder point. */
  onReorderPointChange(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.item.update((item) => ({ ...item, reorderPoint: value === '' ? null : parseInt(value, 10) }));
  }
}
