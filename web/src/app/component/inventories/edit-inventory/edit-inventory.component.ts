import { DialogLayoutComponent } from "../../../ui/dialog-layout/dialog-layout.component";
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, computed, OnInit, signal, WritableSignal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { InventoriesService } from '../../../service/inventories.service';
import { Inventory } from '../../../model/inventory';
import { Item, NewItem } from '../../../model/item';
import { ItemFormComponent } from "../item-form/item-form.component";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { switchMap, forkJoin, defaultIfEmpty } from 'rxjs';

@Component({
  selector: "app-details",
  imports: [DialogLayoutComponent, ReactiveFormsModule, RouterLink, ItemFormComponent, MatButtonModule, MatIconModule, MatInputModule],
  templateUrl: "./edit-inventory.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditInventoryComponent implements OnInit {
  inventoryId: string | undefined;
  inventoryForm = new FormGroup({
    name: new FormControl(""),
    description: new FormControl(""),
  });

  inventoryItems: WritableSignal<Item[]> = signal([]);
  onHand = computed(() => this.inventoryItems().reduce((sum, item) => sum + (item.quantity || 0), 0));
  /** Name, description and Delete stay folded away until asked for. */
  detailsOpen = signal(false);
  description = signal('');

  statusMessage: WritableSignal<string | undefined> = signal(undefined)
  title = $localize`Edit Inventory`;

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
    if (!this.inventoryId || !this.inventoryForm.value.name) return;
    this.inventoriesService
      .updateInventory(this.inventoryId, {
        name: this.inventoryForm.value.name,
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
          this.router.navigate(["/inventories"]);
        },
        error: (error: Error) => (this.statusMessage.set(error.message)),
      });
  }

  delete(): void {
    if (!this.inventoryId) return;
    this.inventoriesService.deleteInventory(this.inventoryId).subscribe({
      next: () => {
        this.router.navigate(["/inventories"]);
      },
      error: (error: Error) => (this.statusMessage.set(error.message)),
    });
  }

  addItem() {
    this.inventoryItems.update((items) => [
      ...items,
      {} as Item
    ]);
  }

  removeItem(index: number) {
    const item = this.inventoryItems()[index];
    if (this.inventoryId && item?.uuid) {
      this.inventoriesService.deleteInventoryItem(this.inventoryId, item.uuid).subscribe({
        error: (error: Error) => this.statusMessage.set(error.message),
      });
    }
    this.inventoryItems.update((items) => items.filter((_, i) => i !== index));
  }
}
