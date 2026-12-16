import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

/**
 * − quantity + in one 32px control, for whole quantities that can't go below 0.
 * `<app-stepper [(value)]="quantity" inputId="item-1-quantity" name="quantity" />`
 */
@Component({
  selector: 'app-stepper',
  templateUrl: './stepper.component.html',
  styleUrl: './stepper.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StepperComponent {
  value = model<number | undefined>();
  inputId = input<string>();
  name = input<string>();
  /** The input's accessible name. */
  label = input($localize`Quantity`);
  required = input(true);

  step(by: number) {
    this.value.set(Math.max(0, (this.value() || 0) + by));
  }

  typed(event: Event) {
    const value = parseInt((event.target as HTMLInputElement).value);
    this.value.set(Number.isNaN(value) ? undefined : value);
  }
}
