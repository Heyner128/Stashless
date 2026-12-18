import { DialogLayoutComponent } from "../../../ui/dialog-layout/dialog-layout.component";
import { ChangeDetectionStrategy, Component, inject, signal, WritableSignal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { InventoriesService } from '../../../service/inventories.service';
import { Router } from '@angular/router';
import {ItemFormComponent} from "../item-form/item-form.component";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { NewItem } from '../../../model/item';
import { defaultIfEmpty, forkJoin, switchMap } from 'rxjs';
import { ValidateDirective } from '../../../ui/validate/validate.directive';
import { NoticeService } from '../../../ui/notice/notice.service';
import { DialogForm } from '../../route-dialog/route-dialog.component';

@Component({
  selector: "app-create",
  imports: [DialogLayoutComponent, ValidateDirective, ReactiveFormsModule, ItemFormComponent, MatButtonModule, MatIconModule, MatInputModule],
  templateUrl: "./create-inventory.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateInventoryComponent implements DialogForm {
  private readonly notice = inject(NoticeService);
  inventoryForm = new FormGroup({
    name: new FormControl(""),
    description: new FormControl(""),
  });

  inventoryItems: WritableSignal<NewItem[]> = signal([{} as NewItem]);

  statusMessage: WritableSignal<string | undefined> = signal(undefined);

  private saved = this.state();

  constructor(
    private readonly inventoriesService: InventoriesService,
    private readonly router: Router
  ) {}

  create() {
    const name = this.inventoryForm.value.name;
    if (!name) return;
    this.inventoriesService
      .createInventory({
        name,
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
          this.saved = this.state();
          this.notice.show($localize`Created ${name}:name:`);
          this.router.navigate(["/inventories"]);
        },
        error: (error) => this.statusMessage.set(error.message),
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
      {} as NewItem
    ]);
  }

  removeItem(index: number) {
    this.inventoryItems.update((items) => items.filter((_, i) => i !== index));
  }
}
