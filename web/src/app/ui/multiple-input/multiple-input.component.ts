import { ChangeDetectionStrategy, Component, computed, ElementRef, input, InputSignal, model, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';

/** Free-text values as removable Material chips; bind `[(values)]`. */
@Component({
  selector: 'app-multiple-input',
  imports: [MatChipsModule, MatIconModule],
  templateUrl: './multiple-input.component.html',
  styleUrl: './multiple-input.component.scss',
  // Styles reach into the Material chips (scoped by the app-multiple-input element).
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MultiInputComponent {
  name: InputSignal<string> = input.required<string>();
  values = model.required<string[]>();
  currentInput = signal<string>('');
  inputElement = viewChild<ElementRef<HTMLInputElement>>('input');
  required = input<boolean>(false);
  /** "Size values": the chip list's label, and lower-cased its input's placeholder. */
  valuesLabel = computed(() => $localize`${this.name()}:optionName: values`);

  removeLabel(value: string) {
    return $localize`remove ${value}:value:`;
  }

  onInput(event: Event) {
    this.currentInput.set((event.target as HTMLInputElement).value);
  }

  addValue() {
    const value = this.currentInput().trim();
    if (!value || this.values().includes(value)) return;
    this.values.set([...this.values(), value]);
    this.currentInput.set('');
    const inputElement = this.inputElement();
    if (inputElement) {
      inputElement.nativeElement.value = '';
    }
  }

  removeValue(value: string) {
    this.values.set(this.values().filter((other) => other !== value));
  }
}
