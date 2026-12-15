import { Routes } from '@angular/router';
import { LayoutComponent } from './component/layout/layout.component';
import { loginGuard } from './guard/login.guard';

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
      },
      {
        path: 'inventories/create',
        loadComponent: () =>
          import('./component/inventories/create-inventory/create-inventory.component').then((m) => m.CreateInventoryComponent),
      },
      {
        path: 'inventories/:id',
        loadComponent: () =>
          import('./component/inventories/edit-inventory/edit-inventory.component').then((m) => m.EditInventoryComponent),
      },
      {
        path: 'inventories/:id/history',
        loadComponent: () =>
          import('./component/inventories/inventory-history/inventory-history.component').then((m) => m.InventoryHistoryComponent),
      },
      {
        path: 'products',
        loadComponent: () => import('./component/products/products.component').then((m) => m.ProductsComponent),
      },
      {
        path: 'products/create',
        loadComponent: () =>
          import('./component/products/create-product/create-product.component').then((m) => m.CreateProductComponent),
      },
      {
        path: 'products/:id',
        loadComponent: () =>
          import('./component/products/edit-product/edit-product.component').then((m) => m.EditProductComponent),
      },
      {
        path: 'user',
        loadComponent: () => import('./component/edit-user/edit-user.component').then((m) => m.EditUserComponent),
      },
      {
        path: 'error',
        loadComponent: () => import('./component/error/error.component').then((m) => m.ErrorComponent),
      },
    ],
  },
];
