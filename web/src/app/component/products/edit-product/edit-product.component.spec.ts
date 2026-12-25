import { NO_ANIMATIONS } from '../../../../testing/animations';
import type { Mock } from "vitest";
import { TestBed } from '@angular/core/testing';

import { EditProductComponent } from './edit-product.component';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideRouter, Router } from '@angular/router';
import { ProductsService } from '../../../service/products.service';
import { AuthenticationService } from '../../../../shared/service/authentication.service';
import { of, throwError } from 'rxjs';
import { User } from '../../../../shared/model/user';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { ProductsComponent } from '../products.component';
import { ErrorComponent } from '../../error/error.component';
import { InputTesting } from '../../../../testing/input';
import { OptionsService } from '../../../service/options.service';
import { provideOAuthClient } from "angular-oauth2-oidc";

const MOCK_USER: User = {
    username: "test_user",
    email: "test@test.com",
    authorities: ["USER"],
};

const MOCK_DATE = new Date(Date.UTC(2022, 1, 1));

const MOCK_PRODUCT = {
    id: "1",
    name: "Product 1",
    description: "Description 1",
    brand: "Brand 1",
    user: MOCK_USER,
    createdAt: MOCK_DATE,
    updatedAt: MOCK_DATE,
};

const MOCK_OPTIONS = [
    {
        id: "1",
        name: "Color",
        values: ["Red", "Blue", "Green"],
        createdAt: MOCK_DATE,
        updatedAt: MOCK_DATE,
    },
    {
        id: "2",
        name: "Size",
        values: ["Small", "Medium", "Large"],
        createdAt: MOCK_DATE,
        updatedAt: MOCK_DATE,
    },
];


describe('EditProductComponent', () => {
    let harness: RouterTestingHarness;
    let router: Router;
    let productsService: ProductsService;
    let optionsService: OptionsService;

    let authenticationService: AuthenticationService;
    let getProductSpy: Mock;
    let updateProductSpy: Mock;
    let deleteProductSpy: Mock;
    let updateOptionsSpy: Mock;

    let nameInput: HTMLInputElement | null;
    let descriptionInput: HTMLTextAreaElement | null;
    let brandInput: HTMLInputElement | null;
    let optionNameInput: HTMLInputElement | null;
    let addOptionButton: HTMLButtonElement | null;
    let submitButton: HTMLButtonElement | null;
    let deleteButton: HTMLButtonElement | null;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [EditProductComponent],
            providers: [
                provideRouter([
                    { path: "products/:id", component: EditProductComponent },
                    { path: "products", component: ProductsComponent },
                    { path: "error", component: ErrorComponent },
                ]),
                provideHttpClient(withXhr()),
                provideOAuthClient(),
                NO_ANIMATIONS,
            ]
        })
            .compileComponents();


        injectDependencies();
        stubAuthentication();
        stubProducts();
        stubOptions();
        await initializeRouter();

        initializeHtmlElements();
        harness.detectChanges();
    });

    function injectDependencies() {
        router = TestBed.inject(Router);
        productsService = TestBed.inject(ProductsService);
        optionsService = TestBed.inject(OptionsService);
        authenticationService = TestBed.inject(AuthenticationService);
    }

    function stubAuthentication() {
        vi.spyOn(authenticationService, "isAuthenticated").mockReturnValue(true);
    }

    function stubProducts() {
        updateProductSpy = vi.spyOn(productsService, 'updateProduct').mockReturnValue(of(MOCK_PRODUCT));
        getProductSpy = vi.spyOn(productsService, 'getProduct').mockReturnValue(of(MOCK_PRODUCT));
        deleteProductSpy = vi.spyOn(productsService, 'deleteProduct').mockReturnValue(of({}));
        vi.spyOn(productsService, 'getProducts').mockReturnValue(of([MOCK_PRODUCT]));
    }

    function stubOptions() {
        updateOptionsSpy = vi.spyOn(optionsService, 'updateOptions').mockReturnValue(of(MOCK_OPTIONS));
        // A product without options yet, so the test adds one.
        vi.spyOn(optionsService, 'getOptions').mockReturnValue(of([]));
    }

    async function initializeRouter() {
        harness = await RouterTestingHarness.create();
        await harness.navigateByUrl(`/products/${MOCK_PRODUCT.id}`, EditProductComponent);
    }

    function initializeHtmlElements() {
        nameInput = harness.routeNativeElement!.querySelector('.product-form__fields input[name="name"]');
        descriptionInput = harness.routeNativeElement!.querySelector('.product-form__fields textarea[name="description"]');
        brandInput = harness.routeNativeElement!.querySelector('.product-form__fields input[name="brand"]');
        optionNameInput = harness.routeNativeElement!.querySelector('.options-form__input input[name="optionName"]');
        addOptionButton = harness.routeNativeElement!.querySelector('.options-form__add');
        submitButton = harness.routeNativeElement!.querySelector('button.product-form__submit');
        deleteButton = harness.routeNativeElement!.querySelector('button.product-form__delete');
    }



    async function fillForm() {
        InputTesting.insertText(nameInput!, "Updated Product");
        InputTesting.insertText(descriptionInput!, "Updated Description");
        InputTesting.insertText(brandInput!, "Updated Brand");
        InputTesting.insertText(optionNameInput!, "New Option");
        addOptionButton!.click();
        harness.detectChanges();
        fillOptionValue("any value");
        harness.detectChanges();

        submitButton!.click();

        await harness.fixture.whenStable();
        harness.detectChanges();
    }

    function fillOptionValue(value: string) {
        const optionValue = harness.routeNativeElement!.querySelector("app-multiple-input .values__input") as HTMLInputElement;
        InputTesting.insertText(optionValue, value);
        const addValueButton = harness.routeNativeElement!.querySelector("app-multiple-input .values__add") as HTMLButtonElement;
        addValueButton.click();
    }


    it('should initialize the form with product data', () => {
        expect(nameInput?.value).toBe(MOCK_PRODUCT.name);
        expect(descriptionInput?.value).toBe(MOCK_PRODUCT.description);
        expect(brandInput?.value).toBe(MOCK_PRODUCT.brand);
    });

    it('should save the product and its options, then go back to /products', async () => {
        await fillForm();

        expect(updateProductSpy).toHaveBeenCalledWith(MOCK_PRODUCT.id, {
            name: 'Updated Product',
            description: 'Updated Description',
            brand: 'Updated Brand',
        });
        expect(updateOptionsSpy).toHaveBeenCalledWith(MOCK_PRODUCT.id, [expect.objectContaining({ name: 'New Option', values: ['any value'] })]);
        expect(router.url).toBe('/products');
    });

    it('should show an error message if the update fails', async () => {
        const errorMessage = 'Update failed';
        updateProductSpy.mockReturnValue(throwError(() => new Error(errorMessage)));
        await fillForm();

        expect(harness.routeNativeElement?.textContent).toContain(errorMessage);
    });

    /** Answers the confirm dialog that Delete opens. */
    async function answer(choice: 'delete' | 'cancel') {
        harness.detectChanges();
        await harness.fixture.whenStable();
        const buttons = document.querySelectorAll<HTMLButtonElement>('app-confirm-dialog button');
        buttons[choice === 'delete' ? 1 : 0].click();
        await harness.fixture.whenStable();
        harness.detectChanges();
    }

    it('should delete the product and redirect to /products', async () => {
        deleteButton!.click();
        await answer('delete');

        expect(deleteProductSpy).toHaveBeenCalledWith(MOCK_PRODUCT.id);
        expect(router.url).toBe('/products');
    });

    it('should show an error message if the delete fails', async () => {
        const errorMessage = 'Delete failed';
        deleteProductSpy.mockReturnValue(throwError(() => new Error(errorMessage)));
        deleteButton!.click();
        await answer('delete');

        harness.detectChanges();
        await harness.fixture.whenStable();


        expect(harness.routeNativeElement?.textContent).toContain(errorMessage);
    });

    it('should redirect to error page if the product is not found', async () => {
        getProductSpy.mockReturnValue(throwError(() => new Error('Product not found')));
        await harness.navigateByUrl('/products');
        await harness.navigateByUrl(`/products/${MOCK_PRODUCT.id}`);
        await harness.fixture.whenStable();
        expect(router.url).toBe('/error');
    });
});
