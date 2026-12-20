import { TestBed } from '@angular/core/testing';

import { ProductsComponent } from './products.component';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { RouterTestingHarness } from '@angular/router/testing';
import { ProductsService } from '../../service/products.service';
import { AuthenticationService } from '../../../shared/service/authentication.service';
import { of } from 'rxjs';
import { User } from '../../../shared/model/user';
import { Product } from '../../model/product';
import { provideOAuthClient } from "angular-oauth2-oidc";

const MOCK_USER: User = {
    username: "test_user",
    email: "test@test.com",
    authorities: ["USER"],
};

const MOCK_DATE = new Date(Date.UTC(2022, 1, 1));

const MOCK_PRODUCTS: Product[] = [
    {
        id: "1",
        name: "Product 1",
        description: "Description 1",
        brand: "Brand 1",
        variants: 3,
        onHand: 1250,
        user: MOCK_USER,
        createdAt: MOCK_DATE,
        updatedAt: MOCK_DATE,
    },
    {
        id: "2",
        name: "Product 2",
        description: "Description 2",
        brand: "Brand 2",
        variants: 2,
        onHand: 0,
        user: MOCK_USER,
        createdAt: MOCK_DATE,
        updatedAt: MOCK_DATE,
    },
];

describe('ProductsComponent', () => {
    let component: ProductsComponent;
    let harness: RouterTestingHarness;
    let router: Router;
    let productsService: ProductsService;
    let authenticationService: AuthenticationService;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [ProductsComponent],
            providers: [
                provideOAuthClient(),
                provideHttpClient(withXhr()),
                provideRouter([{
                        path: '**', component: ProductsComponent
                    }])
            ]
        })
            .compileComponents();
        injectDependencies();
        stubAuthentication();
        stubProducts();
        await initializeRouter();
        harness.fixture.autoDetectChanges();
    });

    function injectDependencies() {
        router = TestBed.inject(Router);
        productsService = TestBed.inject(ProductsService);
        authenticationService = TestBed.inject(AuthenticationService);
    }

    function stubAuthentication() {
        vi.spyOn(authenticationService, "isAuthenticated").mockReturnValue(true);
    }

    function stubProducts() {
        vi.spyOn(productsService, 'getProducts').mockReturnValue(of(MOCK_PRODUCTS));
    }

    async function initializeRouter() {
        harness = await RouterTestingHarness.create();
        component = await harness.navigateByUrl("/products", ProductsComponent);
    }

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should show the products names', () => {
        MOCK_PRODUCTS.forEach((product) => {
            expect(harness.routeNativeElement!.textContent).toContain(product.name);
        });
    });

    it('should show the products descriptions', () => {
        MOCK_PRODUCTS.forEach((product) => {
            expect(harness.routeNativeElement!.textContent).toContain(product.description);
        });
    });

    it('should show the products brands', () => {
        MOCK_PRODUCTS.forEach((product) => {
            expect(harness.routeNativeElement!.textContent).toContain(product.brand);
        });
    });

    it('should redirect to /inventories/create when create button is clicked', async () => {
        const createButton: HTMLAnchorElement | null = harness.routeNativeElement!.querySelector('.products__header a');
        expect(createButton).toBeTruthy();
        createButton!.click();
        await harness.fixture.whenStable();
        expect(router.url).toBe('/products/create');
    });
    it('should show each product\'s variants and stock, red when its variants have none', () => {
        const rows = harness.routeNativeElement!.querySelectorAll('tr.mat-mdc-row');
        const cells = (row: Element) => [...row.querySelectorAll('td.numeric')].map((td) => td.textContent!.trim());
        expect(cells(rows[0])).toEqual(['3', '1,250']);
        expect(cells(rows[1])).toEqual(['2', '0']);
        expect(rows[0].querySelector('td.numeric--danger')).toBeNull();
        expect(rows[1].querySelector('td.numeric--danger')!.textContent!.trim()).toBe('0');
    });

    it('should repeat brand, variants and stock under the name for phones', () => {
        const subs = [...harness.routeNativeElement!.querySelectorAll('.list-table__sub')].map((s) => s.textContent!.replace(/\s+/g, ' ').trim());
        expect(subs).toEqual(['Brand 1 · 3 variants · 1,250 on hand', 'Brand 2 · 2 variants · 0 on hand']);
    });
});
