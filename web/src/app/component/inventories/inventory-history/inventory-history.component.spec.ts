import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideOAuthClient } from 'angular-oauth2-oidc';
import { of, throwError } from 'rxjs';
import { InventoryHistoryComponent } from './inventory-history.component';
import { InventoriesService } from '../../../service/inventories.service';
import { AuthenticationService } from '../../../../shared/service/authentication.service';
import { ErrorComponent } from '../../error/error.component';
import { Inventory } from '../../../model/inventory';
import { Item } from '../../../model/item';
import { MovementPage } from '../../../model/movement';

const PAGE: MovementPage = {
  items: [
    { id: 'm2', skuId: 's1', skuName: 'Shirt, M', change: -3, quantityAfter: 9, reason: 'ADJUSTED', createdBy: 'test', createdAt: '2026-12-10T10:00:00Z' },
    { id: 'm1', skuId: 's1', skuName: 'Shirt, M', change: 12, quantityAfter: 12, reason: 'RECEIVED', createdBy: 'test', createdAt: '2026-12-01T10:00:00Z' },
  ],
  page: 0,
  totalPages: 2,
};

describe('InventoryHistoryComponent', () => {
  let harness: RouterTestingHarness;
  let service: InventoriesService;
  let router: Router;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideOAuthClient(),
        provideHttpClient(withXhr()),
        provideRouter([
          { path: 'error', component: ErrorComponent },
          { path: 'inventories/:id/history', component: InventoryHistoryComponent },
        ]),
      ],
    });
    service = TestBed.inject(InventoriesService);
    router = TestBed.inject(Router);
    vi.spyOn(TestBed.inject(AuthenticationService), 'isAuthenticated').mockReturnValue(true);
    vi.spyOn(service, 'getInventory').mockReturnValue(of({ id: 'inv', name: 'Warehouse' } as Inventory));
    vi.spyOn(service, 'getInventoryItems').mockReturnValue(of([{ uuid: 's1', name: 'Shirt, M' } as Item]));
    harness = await RouterTestingHarness.create();
  });

  async function open(url: string) {
    await harness.navigateByUrl(url, InventoryHistoryComponent);
    harness.fixture.autoDetectChanges();
    await harness.fixture.whenStable();
    return harness.routeNativeElement as HTMLElement;
  }

  it('lists the movements with signed changes, reasons and the quantity after', async () => {
    vi.spyOn(service, 'getMovements').mockReturnValue(of(PAGE));
    const element = await open('/inventories/inv/history');

    expect(element.querySelector('h1')?.textContent).toContain('Warehouse');
    const rows = Array.from(element.querySelectorAll('tr.history__row')).map((row) => row.textContent);
    expect(rows[0]).toContain('−3');
    expect(rows[0]).toContain('Adjusted');
    expect(rows[1]).toContain('+12');
    expect(rows[1]).toContain('Received');
    expect(element.querySelector('tr.history__row .numeric--down')?.textContent).toBe('−3');
    expect(element.querySelector('tr.history__row:nth-child(2) .numeric--up')?.textContent).toBe('+12');
    // On phones the reason sits under the item.
    expect(element.querySelector('tr.history__row .list-table__sub')?.textContent).toContain('Adjusted');
  });

  it('filters by the item and page in the URL', async () => {
    const getMovements = vi.spyOn(service, 'getMovements').mockReturnValue(of(PAGE));
    await open('/inventories/inv/history?sku=s1&page=1');

    expect(getMovements).toHaveBeenCalledWith('inv', { sku: 's1', page: 1 });
  });

  it('pages to older movements', async () => {
    vi.spyOn(service, 'getMovements').mockReturnValue(of(PAGE));
    const element = await open('/inventories/inv/history');

    (Array.from(element.querySelectorAll('.history__pages button')).find((b) => b.textContent?.includes('Older')) as HTMLButtonElement).click();
    await harness.fixture.whenStable();

    expect(router.url).toBe('/inventories/inv/history?page=1');
  });

  it('says when there are no changes yet', async () => {
    vi.spyOn(service, 'getMovements').mockReturnValue(of({ items: [], page: 0, totalPages: 0 }));
    const element = await open('/inventories/inv/history');

    expect(element.textContent).toContain('No stock changes yet.');
    expect(element.querySelector('.history__pages')).toBeNull();
  });

  it('names the filtered item when it has no changes', async () => {
    vi.spyOn(service, 'getMovements').mockReturnValue(of({ items: [], page: 0, totalPages: 0 }));
    const element = await open('/inventories/inv/history?sku=s1');

    expect(element.textContent).toContain('No changes to Shirt, M yet.');
  });

  it('shows the error page when the history cannot be loaded', async () => {
    vi.spyOn(service, 'getMovements').mockReturnValue(throwError(() => new Error('nope')));
    await harness.navigateByUrl('/inventories/inv/history');
    await harness.fixture.whenStable();

    expect(router.url).toBe('/error');
  });
});
