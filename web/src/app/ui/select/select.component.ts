import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, model, output, ViewEncapsulation } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { SelectOption } from '../../model/selectOption';

/** mat-select fed with plain objects (or strings), labelled/valued by attribute name. */
@Component({
  selector: 'app-select',
  imports: [MatFormFieldModule, MatSelectModule],
  templateUrl: './select.component.html',
  styleUrl: './select.component.scss',
  // Styles reach into the Material form field (scoped by the app-select element).
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectComponent {
  isOpen = model<boolean>(false);
  objects = input.required<Object[] | string[]>();
  defaultValue = input<unknown>();
  valueAttribute = input<string>('');
  labelAttribute = input<string>('');
  placeholder = input<string>($localize`Select an option`);
  required = input<boolean>(false);
  disabled = input<boolean>(false);
  name = input.required<string>();
  select = output<SelectOption>();

  options = computed<SelectOption[]>(() =>
    (this.objects() ?? []).map((obj) => ({
      text: typeof obj === 'string' ? obj : (obj as any)[this.labelAttribute()],
      value: typeof obj === 'string' ? obj : (obj as any)[this.valueAttribute()],
    })),
  );
  // Follows defaultValue once the options arrive; then whatever the user picks.
  selectedOption = linkedSignal<SelectOption | undefined>(() =>
    this.options().find((option) => option.value === this.defaultValue()),
  );

  onSelect(value: SelectOption['value']) {
    const option = this.options().find((o) => o.value === value);
    if (!option) return;
    this.selectedOption.set(option);
    this.select.emit(option);
  }
}
