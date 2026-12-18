import { DialogLayoutComponent } from "../../../ui/dialog-layout/dialog-layout.component";
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, computed, inject, OnInit, signal, WritableSignal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { InventoriesService } from '../../../service/inventories.service';
import { Inventory } from '../../../model/inventory';
import { Item, NewItem } from '../../../model/item';
import { ItemFormComponent } from "../item-form/item-form.component";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { switchMap, forkJoin, defaultIfEmpty, filter } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';
import { ValidateDirective } from '../../../ui/validate/validate.directive';
import { NoticeService } from '../../../ui/notice/notice.service';
import { confirm, confirmDelete } from '../../../ui/confirm-dialog/confirm-dialog.component';
import { DialogForm } from '../../route-dialog/route-dialog.component';

@Component({
  selector: "app-details",
  imports: [DialogLayoutComponent, ValidateDirective, ReactiveFormsModule, RouterLink, ItemFormComponent, MatButtonModule, MatIconModule, MatInputModule],
  templateUrl: "./edit-inventory.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditInventoryComponent implements OnInit, DialogForm {
  private readonly dialog = inject(MatDialog);
  private readonly notice = inject(NoticeService);
  inventoryId: string | undefined;
  inventoryForm = new FormGroup({
    name: new FormControl(""),
    description: new FormControl(""),
  });

  inventoryItems: WritableSignal<Item[]> = signal([]);
  /** False until the items arrive: placeholders instead of "No items yet". */
  itemsLoaded = signal(false);
  onHand = computed(() => this.inventoryItems().reduce((sum, item) => sum + (item.quantity || 0), 0));
  /** Name, description and Delete stay folded away until asked for. */
  detailsOpen = signal(false);
  description = signal('');

  statusMessage: WritableSignal<string | undefined> = signal(undefined)
  title = $localize`Edit Inventory`;
  /** The form as loaded or last saved, to tell unsaved changes. */
  private saved = this.state();

  constructor(
    private readonly router: Router,
    private readonly route: ActivatedRoute,
    private readonly inventoriesService: InventoriesService,
    private readonly changeDetectorRef: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.inventoryId = params.get("id") ?? undefined;
      if (!this.inventoryId) return;
      this.inventoriesService.getInventory(this.inventoryId).subscribe({
        next: (inventory: Inventory) => {
          this.statusMessage.set(undefined);
          this.title = inventory.name;
          this.description.set(inventory.description ?? '');
          this.inventoryForm.patchValue({
            name: inventory.name,
            description: inventory.description,
          });
          this.saved = this.state();
          this.changeDetectorRef.detectChanges();
        },
        error: () => {
          this.router.navigate(["/error"], {
            skipLocationChange: true,
          });
        },
      });

      this.inventoriesService.getInventoryItems(this.inventoryId).subscribe({
        next: (items) => {
          // The API keeps no order: sort by name so the rows don't move between visits.
          this.inventoryItems.set(
            [...items].sort((a, b) => a.name.localeCompare(b.name)).map((item) => {
              return {
                uuid: item.uuid,
                name: item.name,
                costPrice: item.costPrice,
                marginPercentage: item.marginPercentage,
                quantity: item.quantity,
                productUuid: item.productUuid,
                options: item.options,
              } as Item;
            })
          );
          this.itemsLoaded.set(true);
          this.saved = this.state();
          this.changeDetectorRef.detectChanges();
        },
        error: () => {
          this.router.navigate(["/error"], {
            skipLocationChange: true,
          });
        },
      });
    });
  }

  update(): void {
    const name = this.inventoryForm.value.name;
    if (!this.inventoryId || !name) return;
    this.inventoriesService
      .updateInventory(this.inventoryId, {
        name,
        description: this.inventoryForm.value.description ?? undefined,
      })
      .pipe(
        switchMap(inventory => 
          forkJoin(
            this.inventoryItems().map((item) => {
                if(item.uuid) {
                  return this.inventoriesService.updateInventoryItem(
                    inventory.id,
                    item
                  );
                } else {
                  return this.inventoriesService.createInventoryItem(
                    inventory.id,
                    item as NewItem
                  );
                }
              }
            )
          )
          .pipe(
            defaultIfEmpty(inventory)
          )
        )
      )
      .subscribe({
        next: () => {
          this.saved = this.state();
          this.notice.show($localize`Saved ${name}:name:`);
          this.router.navigate(["/inventories"]);
        },
        error: (error: Error) => (this.statusMessage.set(error.message)),
      });
  }

  delete(): void {
    const id = this.inventoryId;
    if (!id) return;
    const name = this.title;
    confirmDelete(this.dialog, name, $localize`Its stock goes with it. This can’t be undone.`)
      .pipe(filter(Boolean), switchMap(() => this.inventoriesService.deleteInventory(id)))
      .subscribe({
        next: () => {
          this.saved = this.state();
          this.notice.show($localize`Deleted ${name}:name:`);
          this.router.navigate(["/inventories"]);
        },
        error: (error: Error) => (this.statusMessage.set(error.message)),
      });
  }

  hasChanges() {
    return this.state() !== this.saved;
  }

  private state() {
    return JSON.stringify([this.inventoryForm.value, this.inventoryItems()]);
  }

  addItem() {
    this.inventoryItems.update((items) => [
      ...items,
      {} as Item
    ]);
  }

  /** A new item just goes; a saved one is deleted at once, after asking. */
  removeItem(index: number) {
    const item = this.inventoryItems()[index];
    const id = this.inventoryId;
    const drop = () => this.inventoryItems.update((items) => items.filter((other) => other !== item));
    if (!id || !item?.uuid) return drop();
    confirm(this.dialog, {
      title: $localize`Remove ${item.name}:name:?`,
      message: $localize`It leaves this inventory now, without Save. Its history stays.`,
      action: $localize`Remove`,
    })
      .pipe(filter(Boolean), switchMap(() => this.inventoriesService.deleteInventoryItem(id, item.uuid)))
      .subscribe({
        next: () => {
          // Already saved: not an unsaved change.
          const [form, items] = JSON.parse(this.saved);
          this.saved = JSON.stringify([form, items.filter((saved: Item) => saved.uuid !== item.uuid)]);
          drop();
          this.notice.show($localize`Removed ${item.name}:name:`);
        },
        error: (error: Error) => this.statusMessage.set(error.message),
      });
  }
}
