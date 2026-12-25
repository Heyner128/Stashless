import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { filter, switchMap } from 'rxjs';
import { DialogLayoutComponent } from '../../../ui/dialog-layout/dialog-layout.component';
import { ValidateDirective } from '../../../ui/validate/validate.directive';
import { NoticeService } from '../../../ui/notice/notice.service';
import { confirmDelete } from '../../../ui/confirm-dialog/confirm-dialog.component';
import { DialogForm } from '../../route-dialog/route-dialog.component';
import { InventoriesService } from '../../../service/inventories.service';
import { ProductsService } from '../../../service/products.service';
import { showErrorPage } from '../../../../shared/util/error-page';
import { ItemFormComponent, ItemRow } from '../item-form/item-form.component';

/**
 * Creates (`/inventories/create`) or edits (`/inventories/:id`) an inventory with its items; Save
 * sends everything in one request, so it all saves or nothing does.
 */
@Component({
  selector: 'app-inventory-form',
  imports: [DialogLayoutComponent, ValidateDirective, ReactiveFormsModule, RouterLink, ItemFormComponent, MatButtonModule, MatIconModule, MatInputModule],
  templateUrl: './inventory-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InventoryFormComponent implements OnInit, DialogForm {
  private readonly dialog = inject(MatDialog);
  private readonly notice = inject(NoticeService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly inventoriesService = inject(InventoriesService);
  private readonly productsService = inject(ProductsService);

  /** Empty when creating. */
  inventoryId: string | undefined;
  form = new FormGroup({
    name: new FormControl(''),
    description: new FormControl(''),
  });
  items = signal<ItemRow[]>([]);
  /** False until an edited inventory arrives: placeholders instead of "No items yet". */
  loaded = signal(false);
  /** The catalog's SKUs, loaded once for every item. */
  skus = rxResource({ stream: () => this.productsService.getSkus(), defaultValue: [] });
  onHand = computed(() => this.items().reduce((sum, item) => sum + item.quantity, 0));
  title = signal($localize`New inventory`);
  description = signal('');
  /** Editing: name, description and Delete stay folded away until asked for; creating shows them. */
  detailsOpen = signal<boolean | undefined>(undefined);
  statusMessage = signal<string | undefined>(undefined);
  /** The form as loaded or last saved, to tell unsaved changes. */
  private saved = this.state();

  ngOnInit(): void {
    this.inventoryId = this.route.snapshot.paramMap.get('id') ?? undefined;
    if (!this.inventoryId) {
      this.items.set([{ quantity: 0 }]);
      this.loaded.set(true);
      this.saved = this.state();
      return;
    }
    this.detailsOpen.set(false);
    this.inventoriesService.getInventory(this.inventoryId).subscribe({
      next: (inventory) => {
        this.title.set(inventory.name);
        this.description.set(inventory.description ?? '');
        this.form.patchValue({ name: inventory.name, description: inventory.description });
        // The API keeps no order: sort by name so the rows don't move between visits.
        this.items.set([...inventory.items].sort((a, b) => a.name.localeCompare(b.name)));
        this.loaded.set(true);
        this.saved = this.state();
      },
      error: (error) => showErrorPage(this.router, error),
    });
  }

  /** The SKUs item [index] can pick: not those the other items hold. */
  skusFor(index: number) {
    const taken = new Set(this.items().filter((_, i) => i !== index).map((item) => item.skuId));
    return this.skus.value().filter((sku) => !taken.has(sku.id));
  }

  setItem(index: number, item: ItemRow) {
    this.items.update((items) => items.map((other, i) => (i === index ? item : other)));
  }

  addItem() {
    this.items.update((items) => [...items, { quantity: 0 }]);
  }

  /** Leaves the list now; the inventory loses it on Save. */
  removeItem(index: number) {
    this.items.update((items) => items.filter((_, i) => i !== index));
  }

  save(): void {
    const name = this.form.value.name;
    if (!name) return;
    const inventory = {
      name,
      description: this.form.value.description ?? '',
      items: this.items().map(({ skuId, quantity, reorderPoint }) => ({ skuId: skuId!, quantity, reorderPoint })),
    };
    const id = this.inventoryId;
    (id ? this.inventoriesService.updateInventory(id, inventory) : this.inventoriesService.createInventory(inventory)).subscribe({
      next: () => {
        this.saved = this.state();
        this.notice.show(id ? $localize`Saved ${name}:name:` : $localize`Created ${name}:name:`);
        this.router.navigate(['/inventories']);
      },
      error: (error: Error) => this.statusMessage.set(error.message),
    });
  }

  delete(): void {
    const id = this.inventoryId;
    if (!id) return;
    const name = this.title();
    confirmDelete(this.dialog, name, $localize`Its stock goes with it. This can’t be undone.`)
      .pipe(filter(Boolean), switchMap(() => this.inventoriesService.deleteInventory(id)))
      .subscribe({
        next: () => {
          this.saved = this.state();
          this.notice.show($localize`Deleted ${name}:name:`);
          this.router.navigate(['/inventories']);
        },
        error: (error: Error) => this.statusMessage.set(error.message),
      });
  }

  hasChanges() {
    return this.state() !== this.saved;
  }

  private state() {
    return JSON.stringify([this.form.value, this.items()]);
  }
}
