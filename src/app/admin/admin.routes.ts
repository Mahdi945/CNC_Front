import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { AdminService } from './admin.service';

const loggedIn: CanActivateFn = () => inject(AdminService).loggedIn() || inject(Router).parseUrl('/admin/login');
const loggedOut: CanActivateFn = () => !inject(AdminService).loggedIn() || inject(Router).parseUrl('/admin');

export const adminRoutes: Routes = [
  { path: 'login', canActivate: [loggedOut], loadComponent: () => import('./login').then((m) => m.AdminLogin) },
  {
    path: '',
    canActivate: [loggedIn],
    loadComponent: () => import('./admin-layout').then((m) => m.AdminLayout),
    children: [
      { path: '', loadComponent: () => import('./dashboard').then((m) => m.Dashboard) },
      { path: 'demandes/:id', loadComponent: () => import('./request-detail').then((m) => m.RequestDetail) },
      { path: 'statistiques', loadComponent: () => import('./traffic').then((m) => m.TrafficPage) },
      { path: 'avis', loadComponent: () => import('./reviews').then((m) => m.ReviewsPage) },
    ],
  },
];
