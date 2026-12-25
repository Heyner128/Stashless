import { afterNextRender, ChangeDetectionStrategy, Component, computed, ElementRef, inject, Injector, input, model, OnInit, output, signal, WritableSignal } from '@angular/core';
import { SelectComponent } from "../../../ui/select/select.component";
import { DisclosureRowComponent } from "../../../ui/disclosure-row/disclosure-row.component";
import { StepperComponent } from "../../../ui/stepper/stepper.component";
import { OptionsService } from '../../../service/options.service';
import { ProductsService } from '../../../service/products.service';
import { SelectOption } from '../../../model/selectOption';
import { Option } from '../../../model/option';
import { rxResource } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { Item, NewItem } from '../../../model/item';
import { map, of } from 'rxjs';
import { ActivatedRoute, RouterLink } from "@angular/router";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";

let nextId = 0;

@Component({
  selector: "app-item-form",
  imports: [SelectComponent, DisclosureRowComponent, StepperComponent, ReactiveFormsModule, RouterLink, MatButtonModule, MatIconModule, MatInputModule],
  templateUrl: "./item-form.component.html",
  styleUrl: "./item-form.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.item--open]': 'open()' },
})
export class ItemFormComponent implements OnInit {
  /** Prefix for this item's element ids: one inventory form holds several items. */
  readonly id = `item-${nextId++}`;
  private readonly route = inject(ActivatedRoute);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  products = rxResource({
    stream: () => this.productsService.getProducts(),
    defaultValue: [],
  });

  item = model<NewItem>(
    {} as NewItem
  );

  options = rxResource({
    stream: () => {
      if (!this.item().productUuid) {
        return of([]);
      }
      return this.optionsService
        .getOptions(this.item().productUuid)
        .pipe(map((options: Option[]) => {
          return options.map((option) => ({
            ...option,
            values: option.values.map((value) => ({
              id: value.concat(option.id ?? ''),
              optionId: option.id,
              value: value
            }))
          }))
        }))
    },
    defaultValue: []
  });

  /** The inventory, for the link to this item's history. */
  inventoryId = input<string>();
  /** Asks the inventory form to remove this item. */
  remove = output<void>();

  /** Opened to show everything but the quantity; a new item starts open. */
  open = signal(false);
  readonly newItemLabel = $localize`New item`;
  uuid = computed(() => (this.item() as Partial<Item>).uuid);
  /** Out at 0, low at or under its reorder point, otherwise nothing to show. */
  state = computed(() => {
    const { quantity, reorderPoint } = this.item();
    if (quantity === 0) return 'out';
    if (reorderPoint != null && quantity <= reorderPoint) return 'low';
    return undefined;
  });
  /** Its option values, e.g. "White / M". */
  variant = computed(() => Object.values(this.item().options ?? {}).join(' / '));

  statusMessage: WritableSignal<string | undefined> = signal(undefined)

  ngOnInit(): void {
    if (!this.uuid()) this.open.set(true);
    // Opened from the home page (?item=<uuid>): show this item.
    if (this.uuid() && this.route.snapshot.queryParamMap.get('item') === this.uuid()) {
      this.open.set(true);
      afterNextRender(() => this.host.nativeElement.scrollIntoView?.({ block: 'center' }), { injector: this.injector });
    }
  }

  setQuantity(quantity: number | undefined) {
    this.item.update((item) => ({ ...item, quantity: quantity as number }));
  }

  constructor(
    private readonly productsService: ProductsService,
    private readonly optionsService: OptionsService
  ) {}

  getDefaultOptionValue(option: Omit<Option, 'values'> & {values: {id: string, value: string, optionId: string | undefined}[]}): string | undefined {
    if(!this.item()?.options) return;
    return Object.entries(this.item().options).find(([name, _]) => (
      name === option.name
    ))?.at(1)?.concat(option.id ?? '')
  }

  onNameChange(event: Event) {
    const inputElement = event.target as HTMLInputElement;
    this.item.update((item) => ({
      ...item,
      name: inputElement.value,
    }))
  }

  onCostPriceChange(event: Event) {
    const inputElement = event.target as HTMLInputElement;
    this.item.update((item) => ({
      ...item,
      costPrice: parseFloat(inputElement.value),
    }));
  }

  onMarginPercentageChange(event: Event) {
    const inputElement = event.target as HTMLInputElement;
    this.item.update((item) => ({
      ...item,
      marginPercentage: parseFloat(inputElement.value),
    }));
  }

  /** An empty field clears the reorder point. */
  onReorderPointChange(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.item.update((item) => ({ ...item, reorderPoint: value === '' ? null : parseInt(value, 10) }));
  }

  refreshProducts() {
    this.products.reload()
  }

  selectProduct(selectedProductOption: SelectOption) {
    const productUuid = selectedProductOption.value;
    this.item.update((item) => ({
      ...item,
      productUuid: productUuid.toString(),
    }));
    this.optionsService
      .getOptions(productUuid.toString())
      .pipe(
        map((options: Option[]) => {
          return options.map((option) => ({
            ...option,
            values: option.values.map((value) => ({
              id: value.concat(option.id ?? ""),
              optionId: option.id,
              value: value,
            })),
          }));
        })
      )
      .subscribe({
        next: (options) => {
          this.options.set(options);
        },
        error: (error: Error) => this.statusMessage.set(error.message),
      });
  }

  selectOption(selectedOption: SelectOption) {
    const option = this.options.value().find(
      (opt) => selectedOption.value.toString().includes(opt.id!) 
    );
    if (option) {
      this.item.update((item) => ({
        ...item,
        options: {
          ...item.options,
          [option.name]: selectedOption.text,
        },
      }));
    }
  }
}

