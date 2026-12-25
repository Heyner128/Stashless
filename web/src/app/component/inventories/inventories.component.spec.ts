import type { Mock } from "vitest";
import { TestBed } from '@angular/core/testing';

import { InventoriesComponent } from './inventories.component';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { InventoriesService } from '../../service/inventories.service';
import { AuthenticationService } from '../../../shared/service/authentication.service';
import { NEVER, Observable, of, throwError } from 'rxjs';
import { User } from '../../../shared/model/user';
import { Inventory } from '../../model/inventory';
import { ErrorComponent } from '../error/error.component';
import { provideOAuthClient } from "angular-oauth2-oidc";

const MOCK_USER: User = {
    username: "test_user",
    email: "test@test.com",
    authorities: ["USER"],
};

const MOCK_DATE = new Date(Date.UTC(2022, 1, 1));

const MOCK_INVENTORIES: Inventory[] = [
    {
        id: "1",
        name: "Inventory 1",
        description: "Description 1",
        items: [],
        itemCount: 3,
        onHand: 1250,
        outOfStock: 1,
        user: MOCK_USER,
        createdAt: MOCK_DATE,
        updatedAt: MOCK_DATE,
    },
    {
        id: "2",
        name: "Inventory 2",
        description: "Description 2",
        items: [],
        itemCount: 2,
        onHand: 40,
        outOfStock: 0,
        user: MOCK_USER,
        createdAt: MOCK_DATE,
        updatedAt: MOCK_DATE,
    },
];

describe('InventoriesComponent', () => {
    let harness: RouterTestingHarness;
    let router: Router;
    let inventoriesService: InventoriesService;
    let authenticationService: AuthenticationService;
    let inventoriesSpy: Mock;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [InventoriesComponent],
            providers: [provideOAuthClient(), provideHttpClient(withXhr()), provideRouter([
                    { path: 'error', component: ErrorComponent },
                    { path: '**', component: InventoriesComponent },
                ])]
        })
            .compileComponents();

        injectDependencies();
        stubAuthentication();
        stubInventories();
        await initializeRouter();
        harness.fixture.autoDetectChanges();
    });

    function injectDependencies() {
        router = TestBed.inject(Router);
        inventoriesService = TestBed.inject(InventoriesService);
        authenticationService = TestBed.inject(AuthenticationService);
    }
    ;

    function stubAuthentication() {
        vi.spyOn(authenticationService, "isAuthenticated").mockReturnValue(true);
    }

    function stubInventories() {
        inventoriesSpy = vi.spyOn(inventoriesService, "getInventories").mockReturnValue(of(MOCK_INVENTORIES));
    }

    async function initializeRouter() {
        harness = await RouterTestingHarness.create();
        await harness.navigateByUrl("/inventories", InventoriesComponent);
    }


    it('should show the inventories names', () => {
        MOCK_INVENTORIES.forEach((inventory) => {
            const componentText = harness.routeNativeElement?.textContent;
            expect(componentText).toContain(inventory.name);
        });
    });

    it('should show the inventories descriptions', () => {
        MOCK_INVENTORIES.forEach((inventory) => {
            const componentText = harness.routeNativeElement?.textContent;
            expect(componentText).toContain(inventory.description);
        });
    });

    it('should show each inventory\'s stock, out of stock in red only when not 0', () => {
        const rows = harness.routeNativeElement!.querySelectorAll('tr.mat-mdc-row');
        const cells = (row: Element) => [...row.querySelectorAll('td.numeric')].map((td) => td.textContent!.trim());
        expect(cells(rows[0])).toEqual(['3', '1,250', '1']);
        expect(cells(rows[1])).toEqual(['2', '40', '0']);
        expect(rows[0].querySelector('td.numeric--danger')!.textContent!.trim()).toBe('1');
        expect(rows[1].querySelector('td.numeric--danger')).toBeNull();
    });

    it('should repeat the numbers under the name for phones', () => {
        const subs = [...harness.routeNativeElement!.querySelectorAll('.list-table__sub')].map((s) => s.textContent!.replace(/\s+/g, ' ').trim());
        expect(subs).toEqual(['3 items · 1,250 on hand · 1 out of stock', '2 items · 40 on hand · 0 out of stock']);
    });

    /** Opens the list afresh with what the API answers. */
    async function openWith(answer: Observable<Inventory[]>) {
        await harness.navigateByUrl('/error'); // leave, so coming back builds the list again
        inventoriesSpy.mockReturnValue(answer);
        await harness.navigateByUrl('/inventories');
        await harness.fixture.whenStable();
        return harness.routeNativeElement!;
    }

    it('should show placeholder rows while loading', async () => {
        const element = await openWith(NEVER);
        expect(element.querySelectorAll('.list-table__empty .skeleton').length).toBe(3);
        expect(element.textContent).not.toContain('No inventories yet');
    });

    it('should offer to create the first inventory when there are none', async () => {
        const element = await openWith(of([]));
        expect(element.querySelector('.skeleton')).toBeNull();
        expect(element.querySelector('.list-table__empty a')!.getAttribute('href')).toBe('/inventories/create');
    });

    it('should show the error page if the inventories cannot be loaded', async () => {
        await openWith(throwError(() => new Error('Error getting inventories')));
        expect(router.url).toBe('/error');
    });
});
