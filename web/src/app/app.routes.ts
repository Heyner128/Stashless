import { Routes } from '@angular/router';
import { LayoutComponent } from './component/layout/layout.component';
import { loginGuard } from './guard/login.guard';
import { RouteDialogComponent } from './component/route-dialog/route-dialog.component';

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
      // Before the list: its ':id' child would take 'create'.
      {
        path: 'inventories/create',
        loadComponent: () =>
          import('./component/inventories/create-inventory/create-inventory.component').then((m) => m.CreateInventoryComponent),
      },
      {
        path: 'inventories',
        loadComponent: () => import('./component/inventories/inventories.component').then((m) => m.InventoriesComponent),
        // Editing opens over the list, in a dialog.
        children: [
          {
            path: ':id',
            component: RouteDialogComponent,
            data: { form: () => import('./component/inventories/edit-inventory/edit-inventory.component').then((m) => m.EditInventoryComponent) },
          },
        ],
      },
      {
        path: 'inventories/:id/history',
        loadComponent: () =>
          import('./component/inventories/inventory-history/inventory-history.component').then((m) => m.InventoryHistoryComponent),
      },
      // Before the list: its ':id' child would take 'create'.
      {
        path: 'products/create',
        loadComponent: () =>
          import('./component/products/create-product/create-product.component').then((m) => m.CreateProductComponent),
      },
      {
        path: 'products',
        loadComponent: () => import('./component/products/products.component').then((m) => m.ProductsComponent),
        // Editing opens over the list, in a dialog.
        children: [
          {
            path: ':id',
            component: RouteDialogComponent,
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
    ],
  },
];
