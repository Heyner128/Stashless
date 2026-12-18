import { ChangeDetectionStrategy, Component, ElementRef, inject, input, model } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

let nextId = 0;

/**
 * A row of a list card that opens to show more: the summary (a button with a chevron), things at
 * its end that stay visible (e.g. a stepper), and the panel under it.
 *
 * ```html
 * <app-disclosure-row [(open)]="open">
 *   <ng-container summary><span class="disclosure__title">TSHIRT-M</span></ng-container>
 *   <app-stepper end [(value)]="quantity" />
 *   …fields shown when open…
 * </app-disclosure-row>
 * ```
 */
@Component({
  selector: 'app-disclosure-row',
  imports: [MatIconModule],
  templateUrl: './disclosure-row.component.html',
  styleUrl: './disclosure-row.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.disclosure--open]': 'open()' },
})
export class DisclosureRowComponent {
  open = model(false);
  /** The panel's id, for aria-controls. */
  panelId = input(`disclosure-${nextId++}`);

  constructor() {
    // A field inside that fails validation (`invalid` doesn't bubble, so listen while capturing)
    // opens the row, so its error shows.
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.addEventListener('invalid', () => this.open.set(true), true);
  }
}
