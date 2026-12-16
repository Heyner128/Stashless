import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

export interface Segment<T> {
  value: T;
  label: string;
  /** A Material Symbols name. */
  icon?: string;
}

/**
 * A few choices side by side, one picked (a radio group): the current one is a white tile on grey.
 * With `iconOnly`, the labels become tooltips and accessible names.
 * `<app-segmented label="Theme" [segments]="themes" [(value)]="theme" iconOnly />`
 */
@Component({
  selector: 'app-segmented',
  imports: [MatIconModule],
  templateUrl: './segmented.component.html',
  styleUrl: './segmented.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'radiogroup', '[attr.aria-label]': 'label()', '[class.segmented--icons]': 'iconOnly()' },
})
export class SegmentedComponent<T> {
  segments = input.required<Segment<T>[]>();
  value = model<T>();
  /** The group's accessible name. */
  label = input.required<string>();
  iconOnly = input(false, { transform: (v: boolean | '') => v !== false });
}
