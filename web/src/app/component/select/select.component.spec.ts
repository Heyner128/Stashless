import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatSelectHarness } from '@angular/material/select/testing';

import { SelectComponent } from './select.component';
import { SelectOption } from '../../model/selectOption';

const MOCK_OPTIONS = [
    { id: 1, name: 'Option 1' },
    { id: 2, name: 'Option 2' },
    { id: 3, name: 'Option 3' }
];

describe('SelectComponent', () => {
    let component: SelectComponent;
    let fixture: ComponentFixture<SelectComponent>;
    let select: MatSelectHarness;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [SelectComponent]
        })
            .compileComponents();

        fixture = TestBed.createComponent(SelectComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('name', 'test-select');
        fixture.componentRef.setInput('objects', MOCK_OPTIONS);
        fixture.componentRef.setInput('valueAttribute', 'id');
        fixture.componentRef.setInput('labelAttribute', 'name');
        fixture.detectChanges();

        select = await TestbedHarnessEnvironment.loader(fixture).getHarness(MatSelectHarness);
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should show the options when opened', async () => {
        await select.open();
        const options = await select.getOptions();
        expect(await Promise.all(options.map((o) => o.getText()))).toEqual(MOCK_OPTIONS.map((o) => o.name));
        expect(component.isOpen()).toBe(true);
    });

    it('should show and emit the selected option, then close', async () => {
        let emitted: SelectOption | undefined;
        component.select.subscribe((option) => (emitted = option));
        await select.open();
        await select.clickOptions({ text: 'Option 2' });
        expect(await select.getValueText()).toBe('Option 2');
        expect(emitted).toEqual({ text: 'Option 2', value: 2 });
        expect(component.isOpen()).toBe(false);
    });

    it('should preselect the default value once the options are known', async () => {
        fixture.componentRef.setInput('defaultValue', 3);
        expect(await select.getValueText()).toBe('Option 3');
    });

    it('should show the placeholder when nothing is selected', async () => {
        expect(await select.getValueText()).toBe('Select an option');
    });

    it('should be disabled when asked', async () => {
        fixture.componentRef.setInput('disabled', true);
        expect(await select.isDisabled()).toBe(true);
    });
});
