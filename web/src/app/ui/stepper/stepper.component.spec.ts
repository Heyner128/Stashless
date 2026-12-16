import { TestBed } from '@angular/core/testing';
import { StepperComponent } from './stepper.component';

describe('StepperComponent', () => {
    it('steps with − and +, never below zero, and takes typed numbers', () => {
        const fixture = TestBed.createComponent(StepperComponent);
        fixture.componentRef.setInput('value', 1);
        fixture.detectChanges();
        const [less, more] = fixture.nativeElement.querySelectorAll('button');
        const input: HTMLInputElement = fixture.nativeElement.querySelector('input');

        less.click();
        expect(fixture.componentInstance.value()).toBe(0);
        fixture.componentInstance.step(-1);
        expect(fixture.componentInstance.value()).toBe(0);
        fixture.detectChanges();
        expect(less.disabled).toBe(true);
        more.click();
        more.click();
        expect(fixture.componentInstance.value()).toBe(2);

        input.value = '12';
        input.dispatchEvent(new Event('input'));
        expect(fixture.componentInstance.value()).toBe(12);
        input.value = '';
        input.dispatchEvent(new Event('input'));
        expect(fixture.componentInstance.value()).toBeUndefined();
        expect(input.getAttribute('aria-label')).toBe('Quantity');
    });
});
