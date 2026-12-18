import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

/**
 * Says what an action did, in one short line at the bottom of the screen (a snackbar), the same
 * after every create, save and delete: `notice.show($localize`Saved ${name}:name:`)`.
 */
@Injectable({ providedIn: 'root' })
export class NoticeService {
  private readonly snackBar = inject(MatSnackBar);

  show(message: string) {
    this.snackBar.open(message, undefined, { duration: 4000, panelClass: 'notice', politeness: 'polite' });
  }
}
