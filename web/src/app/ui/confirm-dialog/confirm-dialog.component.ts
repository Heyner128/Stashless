import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { map, Observable } from 'rxjs';

export interface ConfirmData {
  title: string;
  message: string;
  /** The red button's label. */
  action: string;
}

/**
 * A small dialog that asks before something destructive: a title, one sentence, Cancel and a red
 * action. Use `confirm(dialog, {…})`, which emits true only when the action is picked.
 */
@Component({
  selector: 'app-confirm-dialog',
  imports: [MatDialogModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <mat-dialog-content>{{ data.message }}</mat-dialog-content>
    <mat-dialog-actions>
      <button matButton="outlined" type="button" mat-dialog-close i18n>Cancel</button>
      <button matButton="outlined" class="button-danger confirm-dialog__action" type="button" [mat-dialog-close]="true">{{ data.action }}</button>
    </mat-dialog-actions>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogComponent {
  readonly data: ConfirmData = inject(MAT_DIALOG_DATA);
}

export function confirm(dialog: MatDialog, data: ConfirmData): Observable<boolean> {
  return dialog
    .open(ConfirmDialogComponent, { data, panelClass: 'confirm-dialog', width: '400px', maxWidth: 'calc(100vw - 32px)', role: 'alertdialog' })
    .afterClosed()
    .pipe(map((result) => result === true));
}

/** "Delete Warehouse?" with a red Delete. */
export function confirmDelete(dialog: MatDialog, name: string, message: string): Observable<boolean> {
  return confirm(dialog, { title: $localize`Delete ${name}:name:?`, message, action: $localize`Delete` });
}
