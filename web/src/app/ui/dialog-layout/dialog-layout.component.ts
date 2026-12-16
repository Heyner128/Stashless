import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

/**
 * The frame of a dialog opened over a list (see RouteDialogComponent): a title bar and a footer
 * that stay put, with the content (white `.card`s) on grey between them; a full-screen sheet on
 * phones. Put it as the only child of the dialog's `<form>` (or `<div class="form-dialog__body">`).
 *
 * ```html
 * <form (submit)="save()">
 *   <app-dialog-layout [heading]="name" [subtitle]="description" [(detailsOpen)]="detailsOpen"
 *                      closeLink="/inventories" [status]="error()">
 *     <a dialogActions matButton="outlined" routerLink="history">History</a>
 *     <section class="card">…</section>
 *     <button dialogFooter matButton="filled" type="submit">Save</button>
 *   </app-dialog-layout>
 * </form>
 * ```
 */
@Component({
  selector: 'app-dialog-layout',
  imports: [RouterLink, MatButtonModule, MatIconModule],
  templateUrl: './dialog-layout.component.html',
  styleUrl: './dialog-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DialogLayoutComponent {
  heading = input.required<string>();
  /** A line under the title, e.g. the description. */
  subtitle = input<string>();
  /** The close button's link: the list under the dialog. */
  closeLink = input.required<string | unknown[]>();
  /** Adds a back arrow before the title. */
  backLink = input<string | unknown[]>();
  backLabel = input<string>();
  /** Bind it (two-way) to show Edit details / Hide details in the subtitle. */
  detailsOpen = model<boolean>();
  /** An error, shown in the footer. */
  status = input<string>();
}
