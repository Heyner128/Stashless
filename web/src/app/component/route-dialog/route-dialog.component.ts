import { afterNextRender, ChangeDetectionStrategy, Component, inject, OnDestroy, Type, ViewContainerRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';

/**
 * Shows a child route's form in a dialog over its parent page (a list), so the URL still names
 * what is being edited. The route's `data.form` loads the form component. The form keeps using
 * the route (its params, and navigating to the list when done): leaving the route closes the
 * dialog, and closing the dialog goes back to the list.
 */
@Component({
  selector: 'app-route-dialog',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RouteDialogComponent implements OnDestroy {
  private readonly dialog = inject(MatDialog);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private ref?: MatDialogRef<unknown>;
  private destroyed = false;

  constructor() {
    // Browser only: the server renders the list without the dialog.
    afterNextRender(async () => {
      const form: Type<unknown> = await this.route.snapshot.data['form']();
      if (this.destroyed) return;
      this.ref = this.dialog.open(form, {
        // The form's injector comes from here, so it gets this route.
        viewContainerRef: this.viewContainerRef,
        panelClass: 'form-dialog',
        width: this.route.snapshot.data['width'] ?? '600px',
        maxWidth: 'calc(100vw - 32px)',
        maxHeight: 'calc(100dvh - 64px)',
        autoFocus: 'dialog',
      });
      this.ref.afterClosed().subscribe(() => {
        if (!this.destroyed) this.router.navigate(['..'], { relativeTo: this.route });
      });
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.ref?.close();
  }
}
