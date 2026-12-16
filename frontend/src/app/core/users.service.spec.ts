import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(UsersService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('normalizes display names from the users API response', () => {
    let response: Array<{ displayName?: string | null }> | undefined;
    service.getAll().subscribe((users) => (response = users));

    const request = http.expectOne('/api/v1/users');
    expect(request.request.withCredentials).toBe(true);
    request.flush([
      {
        id: '9',
        email: 'member@example.com',
        display_name: 'Project Member',
        role: 'MEMBER',
      },
    ]);

    expect(response?.[0].displayName).toBe('Project Member');
  });
});
