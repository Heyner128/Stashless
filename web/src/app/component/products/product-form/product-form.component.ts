import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { filter, switchMap } from 'rxjs';
import { DialogLayoutComponent } from '../../../ui/dialog-layout/dialog-layout.component';
import { MultiInputComponent } from '../../../ui/multiple-input/multiple-input.component';
import { SelectComponent } from '../../../ui/select/select.component';
import { ValidateDirective } from '../../../ui/validate/validate.directive';
import { NoticeService } from '../../../ui/notice/notice.service';
import { confirmDelete } from '../../../ui/confirm-dialog/confirm-dialog.component';
import { DialogForm } from '../../route-dialog/route-dialog.component';
import { ProductsService } from '../../../service/products.service';
import { Option } from '../../../model/option';
import { Sku } from '../../../model/sku';
import { showErrorPage } from '../../../../shared/util/error-page';

/**
 * Creates (`/products/create`) or edits (`/products/:id`) a product with its options and SKUs; Save
 * sends everything in one request, so it all saves or nothing does.
 */
@Component({
  selector: 'app-product-form',
  imports: [DialogLayoutComponent, ValidateDirective, ReactiveFormsModule, MultiInputComponent, SelectComponent, MatButtonModule, MatIconModule, MatInputModule],
  templateUrl: './product-form.component.html',
  styleUrl: './product-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductFormComponent implements OnInit, DialogForm {
  private readonly dialog = inject(MatDialog);
  private readonly notice = inject(NoticeService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly productsService = inject(ProductsService);

  /** Empty when creating. */
  productId: string | undefined;
  form = new FormGroup({
    name: new FormControl(''),
    description: new FormControl(''),
    brand: new FormControl(''),
    optionName: new FormControl(''),
  });
  options = signal<Option[]>([]);
  skus = signal<Sku[]>([]);
  /** False until an edited product arrives: placeholders instead of empty lists. */
  loaded = signal(false);
  title = signal($localize`New product`);
  /** Brand and description under the title when editing. */
  subtitle = signal('');
  /** Editing: the fields (and Delete) stay folded away until asked for; creating shows them. */
  detailsOpen = signal<boolean | undefined>(undefined);
  statusMessage = signal<string | undefined>(undefined);
  /** Every combination of option values, e.g. 2 colours × 3 sizes = 6. */
  combinations = computed(() => this.options().reduce((count, option) => count * Math.max(option.values.length, 1), 1));
  /** The form as loaded or last saved, to tell unsaved changes. */
  private saved = this.state();

  ngOnInit(): void {
    this.productId = this.route.snapshot.paramMap.get('id') ?? undefined;
    if (!this.productId) {
      this.loaded.set(true);
      return;
    }
    this.detailsOpen.set(false);
    this.productsService.getProduct(this.productId).subscribe({
      next: (product) => {
        this.title.set(product.name);
        this.subtitle.set([product.brand, product.description].filter(Boolean).join(' · '));
        this.form.patchValue({ name: product.name, description: product.description, brand: product.brand });
        this.options.set(product.options ?? []);
        this.skus.set([...(product.skus ?? [])].sort((a, b) => a.name.localeCompare(b.name)));
        this.loaded.set(true);
        this.saved = this.state();
      },
      error: (error) => showErrorPage(this.router, error),
    });
  }

  addOption() {
    const name = this.form.value.optionName?.trim();
    if (!name || this.options().some((option) => option.name === name)) return;
    this.options.update((options) => [...options, { name, values: [] }]);
    this.form.patchValue({ optionName: '' });
  }

  setValues(index: number, values: string[]) {
    this.options.update((options) => options.map((option, i) => (i === index ? { ...option, values } : option)));
  }

  addSku() {
    this.skus.update((skus) => [...skus, { name: '', costPrice: 0, marginPercentage: 0, options: {} }]);
  }

  /** A stocked SKU can't go: Save then says so and changes nothing. */
  removeSku(index: number) {
    this.skus.update((skus) => skus.filter((_, i) => i !== index));
  }

  updateSku(index: number, change: Partial<Sku>) {
    this.skus.update((skus) => skus.map((sku, i) => (i === index ? { ...sku, ...change } : sku)));
  }

  chooseValue(index: number, option: string, value: string) {
    const sku = this.skus()[index];
    this.updateSku(index, { options: { ...sku.options, [option]: value } });
  }

  numberOf(event: Event): number {
    return parseFloat((event.target as HTMLInputElement).value) || 0;
  }

  textOf(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  save(): void {
    const { name, description, brand } = this.form.value;
    if (!name || !brand) return;
    const options = this.options();
    const product = {
      name,
      brand,
      description: description ?? '',
      options: options.map(({ name, values }) => ({ name, values })),
      // Only choices of options and values that still exist.
      skus: this.skus().map((sku) => ({
        ...sku,
        options: Object.fromEntries(Object.entries(sku.options).filter(([option, value]) => options.some((o) => o.name === option && o.values.includes(value)))),
      })),
    };
    const id = this.productId;
    (id ? this.productsService.updateProduct(id, product) : this.productsService.createProduct(product)).subscribe({
      next: () => {
        this.saved = this.state();
        this.notice.show(id ? $localize`Saved ${name}:name:` : $localize`Created ${name}:name:`);
        this.router.navigateByUrl('/products');
      },
      error: (error: Error) => this.statusMessage.set(error.message),
    });
  }

  delete(): void {
    const id = this.productId;
    if (!id) return;
    const name = this.title();
    confirmDelete(this.dialog, name, $localize`Its options and SKUs go with it. This can’t be undone.`)
      .pipe(filter(Boolean), switchMap(() => this.productsService.deleteProduct(id)))
      .subscribe({
        next: () => {
          this.saved = this.state();
          this.notice.show($localize`Deleted ${name}:name:`);
          this.router.navigate(['/products']);
        },
        error: (error: Error) => this.statusMessage.set(error.message),
      });
  }

  hasChanges() {
    return this.state() !== this.saved;
  }

  private state() {
    const { optionName: _, ...fields } = this.form.value;
    return JSON.stringify([fields, this.options(), this.skus()]);
  }
}
