import type { Mock } from "vitest";
import { TestBed } from '@angular/core/testing';

import { CreateProductComponent } from './create-product.component';
import { User } from '../../../../shared/model/user';
import { RouterTestingHarness } from '@angular/router/testing';
import { ProductsService } from '../../../service/products.service';
import { provideRouter, Router } from '@angular/router';
import { AuthenticationService } from '../../../../shared/service/authentication.service';
import { OptionsService } from '../../../service/options.service';
import { of, throwError } from 'rxjs';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { InputTesting } from '../../../../testing/input';
import { provideOAuthClient } from "angular-oauth2-oidc";

const MOCK_USER: User = {
    username: "test_user",
    email: "test@test.com",
    authorities: ["USER"]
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

const MOCK_OPTIONS = [{
        id: '1',
        name: 'Color',
        values: ['Red', 'Blue', 'Green'],
        createdAt: MOCK_DATE,
        updatedAt: MOCK_DATE,
    }, {
        id: '2',
        name: 'Size',
        values: ['Small', 'Medium', 'Large'],
        createdAt: MOCK_DATE,
        updatedAt: MOCK_DATE,
    }];

describe('CreateProductComponent', () => {
    let harness: RouterTestingHarness;
    let router: Router;
    let productsService: ProductsService;
    let authenticationService: AuthenticationService;
    let optionsService: OptionsService;
    let productsSpy: Mock;
    let createOptionSpy: Mock;

    let nameInput: HTMLInputElement | null;
    let descriptionInput: HTMLTextAreaElement | null;
    let brandInput: HTMLInputElement | null;
    let optionsInput: HTMLInputElement | null;
    let optionsAddButton: HTMLButtonElement | null;
    let submitButton: HTMLButtonElement | null;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [CreateProductComponent],
            providers: [
                provideRouter([{
                        path: '**', component: CreateProductComponent
                    }]),
                provideHttpClient(withXhr()),
                provideOAuthClient()
            ]
        })
            .compileComponents();

        injectDependencies();
        stubAuthentication();
        stubProducts();
        stubOptions();
        await initializeRouter();
        searchForInputs();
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
        productsSpy = vi.spyOn(productsService, 'createProduct').mockReturnValue(of(MOCK_PRODUCT));
    }

    function stubOptions() {
        createOptionSpy = vi.spyOn(optionsService, 'createOption').mockReturnValue(of(MOCK_OPTIONS[0]));
    }

    function searchForInputs() {
        nameInput = document.querySelector('.product-form__fields input[name="name"]');
        descriptionInput = document.querySelector('.product-form__fields textarea[name="description"]');
        brandInput = document.querySelector('.product-form__fields input[name="brand"]');
        optionsInput = document.querySelector('.options-form__input input[name="optionName"]');
        optionsAddButton = document.querySelector('.options-form__add');
        submitButton = document.querySelector('button.product-form__submit');
    }

    async function initializeRouter() {
        harness = await RouterTestingHarness.create();
        await harness.navigateByUrl('/products/create', CreateProductComponent);
    }


    it('should create the product with its options, then go back to /products', async () => {
        InputTesting.insertText(nameInput!, MOCK_PRODUCT.name);
        InputTesting.insertText(descriptionInput!, MOCK_PRODUCT.description);
        InputTesting.insertText(brandInput!, MOCK_PRODUCT.brand);
        InputTesting.insertText(optionsInput!, MOCK_OPTIONS[0].name);
        optionsAddButton!.click();

        submitButton!.click();
        await harness.fixture.whenStable();
        harness.detectChanges();
        expect(productsSpy).toHaveBeenCalledWith({ name: MOCK_PRODUCT.name, description: MOCK_PRODUCT.description, brand: MOCK_PRODUCT.brand });
        expect(createOptionSpy).toHaveBeenCalledWith(MOCK_PRODUCT.id, expect.objectContaining({ name: MOCK_OPTIONS[0].name }));
        expect(router.url).toBe('/products');
    });
});
