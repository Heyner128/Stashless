import { Routes } from '@angular/router';
import { LayoutComponent } from './component/layout/layout.component';
import { loginGuard } from './guard/login.guard';
import { RouteDialogComponent, unsavedChangesGuard } from './component/route-dialog/route-dialog.component';

// Pages are lazy-loaded: each brings only the Material modules it uses.
export const routes: Routes = [
  {
    path: '',
    component: LayoutComponent,
    canActivate: [loginGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./component/home/home.component').then((m) => m.HomeComponent),
      },
      {
        path: 'inventories',
        loadComponent: () => import('./component/inventories/inventories.component').then((m) => m.InventoriesComponent),
        // Creating and editing open over the list, in a dialog ('create' before ':id').
        children: [
          {
            path: 'create',
            component: RouteDialogComponent,
            canDeactivate: [unsavedChangesGuard],
            data: { form: () => import('./component/inventories/create-inventory/create-inventory.component').then((m) => m.CreateInventoryComponent) },
          },
          {
            path: ':id/history',
            component: RouteDialogComponent,
            canDeactivate: [unsavedChangesGuard],
            data: {
              width: '1100px',
              form: () =>
                import('./component/inventories/inventory-history/inventory-history.component').then((m) => m.InventoryHistoryComponent),
            },
          },
          {
            path: ':id',
            component: RouteDialogComponent,
            canDeactivate: [unsavedChangesGuard],
            data: { form: () => import('./component/inventories/edit-inventory/edit-inventory.component').then((m) => m.EditInventoryComponent) },
          },
        ],
      },
      {
        path: 'products',
        loadComponent: () => import('./component/products/products.component').then((m) => m.ProductsComponent),
        // Creating and editing open over the list, in a dialog ('create' before ':id').
        children: [
          {
            path: 'create',
            component: RouteDialogComponent,
            canDeactivate: [unsavedChangesGuard],
            data: { form: () => import('./component/products/create-product/create-product.component').then((m) => m.CreateProductComponent) },
          },
          {
            path: ':id',
            component: RouteDialogComponent,
            canDeactivate: [unsavedChangesGuard],
            data: { form: () => import('./component/products/edit-product/edit-product.component').then((m) => m.EditProductComponent) },
          },
        ],
      },
      {
        path: 'user',
        loadComponent: () => import('./component/edit-user/edit-user.component').then((m) => m.EditUserComponent),
      },
      {
        path: 'error',
        loadComponent: () => import('./component/error/error.component').then((m) => m.ErrorComponent),
      },
      {
        path: 'not-found',
        loadComponent: () => import('./component/error/error.component').then((m) => m.ErrorComponent),
        data: { notFound: true },
      },
      {
        path: '**',
        loadComponent: () => import('./component/error/error.component').then((m) => m.ErrorComponent),
        data: { notFound: true },
      },
    ],
  },
];
