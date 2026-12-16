import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { AuthService } from './core/auth.service';
import { OrganizationsService } from './core/organizations.service';
import { routes } from './app.routes';

describe('app routes', () => {
  it('redirects the root URL to the dashboard', async () => {
    const user = {
      id: '1',
      email: 'owner@example.com',
      displayName: 'Owner',
      emailVerified: true,
      role: 'MEMBER' as const,
    };
    const organization = { id: '10', name: 'Acme', role: 'OWNER' as const };

    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        {
          provide: AuthService,
          useValue: {
            authenticatedUser: signal(user),
            currentUser: () => of(user),
          },
        },
        {
          provide: OrganizationsService,
          useValue: {
            organizations: signal([organization]),
            activeOrganization: signal(organization),
            isLoading: signal(false),
            isLoaded: signal(true),
            loadAll: () => of([organization]),
          },
        },
      ],
    });

    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/');

    expect(TestBed.inject(Router).url).toBe('/dashboard');
    expect(harness.routeNativeElement?.querySelector('app-dashboard')).toBeTruthy();
  });
});
