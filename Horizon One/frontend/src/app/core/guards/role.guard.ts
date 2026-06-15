import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { isModuleKey } from '../../shared/utils/accessibility.util';

export const roleGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const requiredRoles = route.data?.['roles'] as string[] | undefined;
  const rawModuleKey = route.data?.['moduleKey'] as string | undefined;
  const moduleKey = rawModuleKey && isModuleKey(rawModuleKey) ? rawModuleKey : null;

  if (!moduleKey && (!requiredRoles || requiredRoles.length === 0)) {
    return true;
  }

  const redirectToLogin = router.createUrlTree(['/login']);

  if (!authService.getAccessToken()) {
    return redirectToLogin;
  }

  const cachedUser = authService.getCurrentUser();

  if (cachedUser) {
    if (moduleKey) {
      return authService.canViewModule(moduleKey) ? true : router.createUrlTree(['/dashboard']);
    }

    if (requiredRoles?.includes(cachedUser.role)) {
      return true;
    }

    return router.createUrlTree(['/dashboard']);
  }

  return authService.loadCurrentUser().pipe(
    map((currentUser) => {
      if (moduleKey) {
        return authService.canViewModule(moduleKey)
          ? true
          : router.createUrlTree(['/dashboard']);
      }

      if (requiredRoles?.includes(currentUser.role)) {
        return true;
      }

      return router.createUrlTree(['/dashboard']);
    }),
    catchError(() => of(redirectToLogin)),
  );
};
