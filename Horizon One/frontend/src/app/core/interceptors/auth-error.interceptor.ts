import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { NotificationService } from '../services/notification.service';
import { RequestService } from '../services/request.service';

export const authErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const notificationService = inject(NotificationService);
  const requestService = inject(RequestService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        const isLoginRequest = req.url.includes('/auth/login');

        if (error.status === 401 && !isLoginRequest) {
          localStorage.removeItem('horizonOneCurrentUser');
          localStorage.removeItem('horizonOneAccessToken');
          notificationService.resetUnreadCount();
          requestService.resetPendingReviewCount();
          void router.navigate(['/login']);
        }

        if (error.status === 403 && !isLoginRequest) {
          const message =
            typeof error.error?.message === 'string' ? error.error.message : '';

          if (message.toLowerCase().includes('workspace')) {
            void router.navigate(['/company-settings']);
          }
        }
      }

      return throwError(() => error);
    }),
  );
};
