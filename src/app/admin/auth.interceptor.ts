import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AdminService } from './admin.service';

/** Adds the admin token to protected API calls; logs out when the session has expired. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const admin = inject(AdminService);
  const isProtected = req.url.startsWith(admin.base) && (req.url.includes('/api/admin/') || req.url.endsWith('/api/auth/me'));
  const token = admin.getToken();
  const request = isProtected && token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(request).pipe(
    catchError((err: unknown) => {
      if (isProtected && err instanceof HttpErrorResponse && err.status === 401) admin.logout();
      return throwError(() => err);
    }),
  );
};
