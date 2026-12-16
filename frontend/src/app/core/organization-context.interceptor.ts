import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { OrganizationsService } from './organizations.service';

export const organizationContextInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isOrganizationScopedRequest(request.url)) {
    return next(request);
  }

  const organizationId = inject(OrganizationsService).activeOrganizationId();
  if (!organizationId) {
    return next(request);
  }

  return next(
    request.clone({
      setHeaders: { 'x-organization-id': organizationId },
    }),
  );
};

function isOrganizationScopedRequest(url: string): boolean {
  return (
    url === '/api/v1/users' ||
    url.startsWith('/api/v1/users/') ||
    url === '/api/v1/projects' ||
    url.startsWith('/api/v1/projects/') ||
    url === '/api/v1/tasks' ||
    url.startsWith('/api/v1/tasks/') ||
    url === '/api/v1/organizations/invitations'
  );
}
