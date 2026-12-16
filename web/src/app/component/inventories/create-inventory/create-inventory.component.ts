import { DialogLayoutComponent } from "../../../ui/dialog-layout/dialog-layout.component";
import { ChangeDetectionStrategy, Component,  signal, WritableSignal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { InventoriesService } from '../../../service/inventories.service';
import { Router } from '@angular/router';
import {ItemFormComponent} from "../item-form/item-form.component";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { NewItem } from '../../../model/item';
import { defaultIfEmpty, forkJoin, switchMap } from 'rxjs';

@Component({
  selector: "app-create",
  imports: [DialogLayoutComponent, ReactiveFormsModule, ItemFormComponent, MatButtonModule, MatIconModule, MatInputModule],
  templateUrl: "./create-inventory.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateInventoryComponent {
  inventoryForm = new FormGroup({
    name: new FormControl(""),
    description: new FormControl(""),
  });

  inventoryItems: WritableSignal<NewItem[]> = signal([{} as NewItem]);

  statusMessage: WritableSignal<string | undefined> = signal(undefined);

  constructor(
    private readonly inventoriesService: InventoriesService,
    private readonly router: Router
  ) {}

  create() {
    if (!this.inventoryForm.value.name) return;
    this.inventoriesService
      .createInventory({
        name: this.inventoryForm.value.name,
        description: this.inventoryForm.value.description ?? "",
      })
      .pipe(
        switchMap((inventory) => 
          forkJoin(
            this.inventoryItems().map((item) =>
              this.inventoriesService.createInventoryItem(
                inventory.id,
                item
              )
            )
          ).pipe(
            defaultIfEmpty(inventory)
          )
        )
      )
      .subscribe({
        next: () => {
          this.router.navigate(["/inventories"]);
        },
        error: (error) => this.statusMessage.set(error.message),
      });
  }

  addItem() {
    this.inventoryItems.update((items) => [
      ...items,
      {} as NewItem
    ]);
  }

  removeItem(index: number) {
    this.inventoryItems.update((items) => items.filter((_, i) => i !== index));
  }
}
