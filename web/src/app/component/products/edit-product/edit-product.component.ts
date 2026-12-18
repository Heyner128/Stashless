import { DialogLayoutComponent } from "../../../ui/dialog-layout/dialog-layout.component";
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, computed, inject, OnInit, signal, WritableSignal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ProductsService } from '../../../service/products.service';
import { Option } from '../../../model/option';
import { OptionsService } from '../../../service/options.service';
import { filter, switchMap } from 'rxjs';
import { MultiInputComponent } from "../../../ui/multiple-input/multiple-input.component";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatDialog } from "@angular/material/dialog";
import { ValidateDirective } from "../../../ui/validate/validate.directive";
import { NoticeService } from "../../../ui/notice/notice.service";
import { confirmDelete } from "../../../ui/confirm-dialog/confirm-dialog.component";
import { DialogForm } from "../../route-dialog/route-dialog.component";

@Component({
  selector: "app-edit",
  imports: [DialogLayoutComponent, ValidateDirective, ReactiveFormsModule, MultiInputComponent, MatButtonModule, MatIconModule, MatInputModule],
  templateUrl: "./edit-product.component.html",
  styleUrl: "../product-form.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditProductComponent implements OnInit, DialogForm {
  private readonly dialog = inject(MatDialog);
  private readonly notice = inject(NoticeService);
  productId: string | undefined;
  productForm = new FormGroup({
    name: new FormControl(""),
    description: new FormControl(""),
    brand: new FormControl(""),
    optionName: new FormControl(""),
  });
  options: WritableSignal<Option[]> = signal([]);
  /** False until the options arrive: placeholders instead of an empty list. */
  optionsLoaded = signal(false);
  statusMessage: WritableSignal<string | undefined> = signal(undefined);
  title = $localize`Edit Product`;
  /** Brand and description under the title; the fields (and Delete) stay folded away until asked for. */
  subtitle = signal('');
  detailsOpen = signal(false);
  /** Every value of every option combined, e.g. 2 colours × 3 sizes = 6. */
  /** The form as loaded or last saved, to tell unsaved changes. */
  private saved = this.state();
  variants = computed(() => this.options().reduce((count, option) => count * Math.max(option.values.length, 1), 1));

  constructor(
    private readonly router: Router,
    private readonly route: ActivatedRoute,
    private readonly productsService: ProductsService,
    private readonly optionsService: OptionsService,
    private readonly changeDetectorRef: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.productId = params.get("id") ?? undefined;
      if (!this.productId) return;
      this.productsService.getProduct(this.productId).subscribe({
        next: (product) => {
          this.statusMessage.set(undefined);
          this.title = product.name;
          this.subtitle.set([product.brand, product.description].filter(Boolean).join(' · '));
          this.productForm.patchValue({
            name: product.name,
            description: product.description,
            brand: product.brand,
          });
          this.optionsService.getOptions(product.id).subscribe({
            next: (options) => {
              this.options.set(options);
              this.optionsLoaded.set(true);
              this.saved = this.state();
            },
            error: () => {
              this.router.navigate(["/error"], {
                skipLocationChange: true,
              });
            },
          });
          this.saved = this.state();
          this.changeDetectorRef.markForCheck()
        },
        error: () => {
          this.router.navigate(["/error"], {
            skipLocationChange: true,
          });
        },
      });
    });
  }

  addToOptionsList() {
    if (
      !this.productForm.value.optionName ||
      this.options()
        .map((opt) => opt.name)
        .includes(this.productForm.value.optionName)
    )
      return;
    this.options().push({
      name: this.productForm.value.optionName,
      values: [],
    });
    this.productForm.patchValue({ optionName: "" });
  }

  update(): void {
    const name = this.productForm.value.name;
    if (
      !this.productId ||
      !name ||
      !this.productForm.value.description ||
      !this.productForm.value.brand
    )
      return;
    if(this.options().length === 0) {
      this.statusMessage.set($localize`Product must have at least one option`);
      return;
    }
    this.productsService
      .updateProduct(this.productId, {
        name,
        description: this.productForm.value.description,
        brand: this.productForm.value.brand,
      })
      .pipe(
        switchMap((product) =>
          this.optionsService.updateOptions(product.id, this.options())
        ),
      )
      .subscribe({
        next: () => {
          this.saved = this.state();
          this.notice.show($localize`Saved ${name}:name:`);
          this.router.navigateByUrl("/products");
        },
        error: (error) => this.statusMessage.set(error.message),
      });
  }

  delete(): void {
    const id = this.productId;
    if (!id) return;
    const name = this.title;
    confirmDelete(this.dialog, name, $localize`Its options and variants go with it. This can’t be undone.`)
      .pipe(filter(Boolean), switchMap(() => this.productsService.deleteProduct(id)))
      .subscribe({
        next: () => {
          this.saved = this.state();
          this.notice.show($localize`Deleted ${name}:name:`);
          this.router.navigate(["/products"]);
        },
        error: (error: Error) => this.statusMessage.set(error.message),
      });
  }

  hasChanges() {
    return this.state() !== this.saved;
  }

  private state() {
    return JSON.stringify([this.productForm.value, this.options()]);
  }

  preventEnterSubmit(event: Event) {
    event.preventDefault();
    return false;
  }
}
