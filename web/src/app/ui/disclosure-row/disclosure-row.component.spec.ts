import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DisclosureRowComponent } from './disclosure-row.component';

@Component({
    imports: [DisclosureRowComponent],
    template: `
        <app-disclosure-row [(open)]="open" panelId="panel">
            <span summary>Summary</span>
            <span end class="end">5</span>
            <p class="body">Details</p>
        </app-disclosure-row>`,
})
class HostComponent {
    open = signal(false);
}

describe('DisclosureRowComponent', () => {
    it('opens and closes its panel from the summary', () => {
        const fixture = TestBed.createComponent(HostComponent);
        fixture.detectChanges();
        const element: HTMLElement = fixture.nativeElement;
        const summary = element.querySelector<HTMLButtonElement>('.disclosure__summary')!;
        const panel = element.querySelector<HTMLElement>('#panel')!;

        expect(summary.textContent).toContain('Summary');
        expect(element.querySelector('.disclosure__row .end')).toBeTruthy();
        expect(panel.querySelector('.body')).toBeTruthy();
        expect(panel.hidden).toBe(true);
        expect(summary.getAttribute('aria-controls')).toBe('panel');

        summary.click();
        fixture.detectChanges();
        expect(fixture.componentInstance.open()).toBe(true);
        expect(panel.hidden).toBe(false);
        expect(summary.getAttribute('aria-expanded')).toBe('true');
        expect(element.querySelector('app-disclosure-row')!.classList).toContain('disclosure--open');
    });
});
