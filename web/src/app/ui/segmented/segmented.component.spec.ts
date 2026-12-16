import { TestBed } from '@angular/core/testing';
import { SegmentedComponent } from './segmented.component';

describe('SegmentedComponent', () => {
    const segments = [
        { value: 'light', label: 'Light', icon: 'light_mode' },
        { value: 'dark', label: 'Dark', icon: 'dark_mode' },
    ];

    function create(iconOnly: boolean) {
        const fixture = TestBed.createComponent(SegmentedComponent<string>);
        fixture.componentRef.setInput('segments', segments);
        fixture.componentRef.setInput('label', 'Theme');
        fixture.componentRef.setInput('value', 'light');
        fixture.componentRef.setInput('iconOnly', iconOnly);
        fixture.detectChanges();
        return fixture;
    }

    it('is a radio group whose picked segment is checked', () => {
        const fixture = create(false);
        const host: HTMLElement = fixture.nativeElement;
        expect(host.getAttribute('role')).toBe('radiogroup');
        expect(host.getAttribute('aria-label')).toBe('Theme');
        const radios = Array.from(host.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
        expect(radios.map((r) => r.textContent?.trim())).toEqual(['light_modeLight', 'dark_modeDark']);
        expect(radios.map((r) => r.getAttribute('aria-checked'))).toEqual(['true', 'false']);

        radios[1].click();
        fixture.detectChanges();
        expect(fixture.componentInstance.value()).toBe('dark');
        expect(radios[1].getAttribute('aria-checked')).toBe('true');
    });

    it('names icon-only segments with their labels', () => {
        const radios = Array.from(create(true).nativeElement.querySelectorAll('[role="radio"]')) as HTMLElement[];
        expect(radios.map((r) => r.getAttribute('aria-label'))).toEqual(['Light', 'Dark']);
        expect(radios.map((r) => r.title)).toEqual(['Light', 'Dark']);
        expect(radios[0].textContent?.trim()).toBe('light_mode');
    });
});
