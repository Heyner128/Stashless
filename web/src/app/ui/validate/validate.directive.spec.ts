import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ValidateDirective } from './validate.directive';

@Component({
    imports: [ValidateDirective],
    template: `
        <form appValidate (submit)="saved = saved + 1">
            <div class="field"><label for="name">Name</label><input id="name" required></div>
            <div class="field"><label for="price">Price</label><input id="price" type="number" min="0"></div>
            <div class="field"><input class="hidden" tabindex="-1" required data-error="Choose one"></div>
            <button type="submit">Save</button>
        </form>`,
})
class HostComponent {
    saved = 0;
}

describe('ValidateDirective', () => {
    function create() {
        const fixture = TestBed.createComponent(HostComponent);
        fixture.detectChanges();
        const element = fixture.nativeElement as HTMLElement;
        const $ = <T extends HTMLElement>(selector: string) => element.querySelector<T>(selector)!;
        const type = (selector: string, value: string) => {
            $<HTMLInputElement>(selector).value = value;
            $(selector).dispatchEvent(new Event('input', { bubbles: true }));
        };
        const submit = () => $<HTMLFormElement>('form').requestSubmit();
        const errors = () => Array.from(element.querySelectorAll('.field-error'), (error) => error.textContent);
        return { fixture, $, type, submit, errors };
    }

    it('shows errors under the fields instead of submitting', () => {
        const { fixture, $, type, submit, errors } = create();
        type('#price', '-1');
        submit();

        expect(fixture.componentInstance.saved).toBe(0);
        expect(errors()).toEqual(['Required', 'At least 0', 'Choose one']);
        expect($('#name').closest('.field')!.classList).toContain('field--invalid');
        expect($('#name').getAttribute('aria-invalid')).toBe('true');
        expect($('#name').getAttribute('aria-describedby')).toBe('name-error');
        // A hidden input marks its field but isn't announced as invalid itself.
        expect($('.hidden').hasAttribute('aria-invalid')).toBe(false);
        expect(document.activeElement).toBe($('#name'));
    });

    it('clears an error as it is fixed, and submits once all are', () => {
        const { fixture, $, type, submit, errors } = create();
        submit();
        type('#name', 'Shop');
        expect(errors()).toEqual(['Choose one']);
        expect($('#name').closest('.field')!.classList).not.toContain('field--invalid');
        expect($('#name').hasAttribute('aria-invalid')).toBe(false);

        type('.hidden', 'picked');
        submit();
        expect(errors()).toEqual([]);
        expect(fixture.componentInstance.saved).toBe(1);
    });
});
