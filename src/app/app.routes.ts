import { Routes } from '@angular/router';
import { authGuard } from './core/guard/auth-guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login',
  },
  {
    path: 'login',
    canActivate: [authGuard],
    loadComponent: () => import('./features/auth/login/login').then((module) => module.Login),
  },
  {
    path: 'register',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/auth/register/register').then((module) => module.Register),
  },
  {
    path: 'forgot-password',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/auth/forgot-password/forgot-password').then(
        (module) => module.ForgotPassword,
      ),
  },
  {
    path: 'reset-password/:token',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/auth/reset-password/reset-password').then(
        (module) => module.ResetPassword,
      ),
  },
  {
    path: 'change-password',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/auth/change-password/change-password').then(
        (module) => module.ChangePassword,
      ),
  },
  {
    path: 'account',
    canActivate: [authGuard],
    loadComponent: () => import('./features/account/account').then((module) => module.Account),
  },
  {
    path: 'home',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/videos/home-feed/home-feed').then((module) => module.HomeFeed),
  },
  {
    path: 'tweets',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/tweets/tweets-feed/tweets-feed').then((module) => module.TweetsFeed),
  },
  {
    path: 'channel',
    canActivate: [authGuard],
    loadComponent: () => import('./features/channel/channel').then((module) => module.Channel),
  },
  {
    path: 'channel/:username',
    canActivate: [authGuard],
    loadComponent: () => import('./features/channel/channel').then((module) => module.Channel),
  },
  {
    path: 'watch/:videoId',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/videos/watch-video/watch-video').then((module) => module.WatchVideo),
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
