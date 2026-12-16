import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DialogLayoutComponent } from './dialog-layout.component';

@Component({
    imports: [DialogLayoutComponent],
    template: `
        <form>
            <app-dialog-layout heading="Shop" [subtitle]="subtitle()" [(detailsOpen)]="details" closeLink="/inventories" [status]="status()">
                <a dialogActions class="action">History</a>
                <section class="card">Body</section>
                @if (showSave()) {
                    <button dialogFooter class="save">Save</button>
                }
            </app-dialog-layout>
        </form>`,
})
class HostComponent {
    subtitle = signal<string | undefined>('Front of store');
    details = signal<boolean | undefined>(false);
    status = signal<string | undefined>(undefined);
    showSave = signal(true);
}

describe('DialogLayoutComponent', () => {
    function create() {
        TestBed.configureTestingModule({ providers: [provideRouter([])] });
        const fixture = TestBed.createComponent(HostComponent);
        fixture.detectChanges();
        return { fixture, element: fixture.nativeElement as HTMLElement };
    }

    it('puts the title, actions, content and footer in place', () => {
        const { element } = create();
        expect(element.querySelector('h1')!.textContent).toBe('Shop');
        expect(element.querySelector('.dialog__subtitle')!.textContent).toContain('Front of store');
        expect(element.querySelector('.dialog__header .action')).toBeTruthy();
        expect(element.querySelector('.dialog__close')!.getAttribute('href')).toBe('/inventories');
        expect(element.querySelector('.dialog__footer .save')).toBeTruthy();
        expect(element.querySelector('app-dialog-layout > .card')).toBeTruthy();
    });

    it('toggles the details from the subtitle', () => {
        const { fixture, element } = create();
        const toggle = element.querySelector<HTMLButtonElement>('.dialog__details-toggle')!;
        expect(toggle.textContent?.trim()).toBe('Edit details');
        toggle.click();
        fixture.detectChanges();
        expect(fixture.componentInstance.details()).toBe(true);
        expect(toggle.textContent?.trim()).toBe('Hide details');
    });

    it('has no details toggle unless bound, and shows errors in the footer', () => {
        const { fixture, element } = create();
        fixture.componentInstance.details.set(undefined);
        fixture.componentInstance.status.set('Name is required');
        fixture.detectChanges();
        expect(element.querySelector('.dialog__details-toggle')).toBeNull();
        expect(element.querySelector('.dialog__footer [role="alert"]')!.textContent).toBe('Name is required');
    });

    it('leaves the footer empty (hidden) with nothing to show', () => {
        const { fixture, element } = create();
        fixture.componentInstance.showSave.set(false);
        fixture.detectChanges();
        expect(element.querySelector('.dialog__footer')!.matches(':empty')).toBe(true);
    });
});
