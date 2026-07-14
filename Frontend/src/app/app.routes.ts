import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';
import { AppShellComponent } from './layouts/app-shell.component';

export const routes: Routes = [
  {
    path: '',
    component: AppShellComponent,
    children: [
      { path: '', loadComponent: () => import('./features/home/home.component').then(m => m.HomeComponent), title: 'Durwankur Mobile Training Center' },
      { path: 'about', loadComponent: () => import('./features/home/about.component').then(m => m.AboutComponent), title: 'About Us' },
      { path: 'contact', loadComponent: () => import('./features/contact/contact.component').then(m => m.ContactComponent), title: 'Contact Us' },
      { path: 'gallery', loadComponent: () => import('./features/gallery/gallery.component').then(m => m.GalleryComponent), title: 'Gallery' },
      { path: 'products', loadComponent: () => import('./features/products/products.component').then(m => m.ProductsComponent), title: 'Spare Parts & Accessories' },
      { path: 'courses', loadComponent: () => import('./features/courses/courses.component').then(m => m.CoursesComponent), title: 'Mobile Repair Courses' },
      { path: 'courses/my', loadComponent: () => import('./features/courses/my-courses.component').then(m => m.MyCoursesComponent), canActivate: [authGuard], title: 'My Courses' },
      { path: 'repairs', loadComponent: () => import('./features/repairs/repairs.component').then(m => m.RepairsComponent), canActivate: [authGuard], title: 'My Repairs' },
      { path: 'cart', loadComponent: () => import('./features/cart/cart.component').then(m => m.CartComponent), canActivate: [authGuard], title: 'Cart' },
      { path: 'orders', loadComponent: () => import('./features/orders/orders.component').then(m => m.OrdersComponent), canActivate: [authGuard], title: 'My Orders' },
      { path: 'profile', loadComponent: () => import('./features/profile/profile.component').then(m => m.ProfileComponent), canActivate: [authGuard], title: 'My Profile' },
      { path: 'admin', loadComponent: () => import('./features/admin/admin-dashboard.component').then(m => m.AdminDashboardComponent), canActivate: [authGuard, adminGuard], title: 'Admin Dashboard' },
    ]
  },
  { path: 'login', loadComponent: () => import('./features/auth/login.component').then(m => m.LoginComponent), title: 'Login' },
  { path: 'register', loadComponent: () => import('./features/auth/register.component').then(m => m.RegisterComponent), title: 'Create Account' },
  { path: 'forgot-password', loadComponent: () => import('./features/auth/password-recovery.component').then(m => m.PasswordRecoveryComponent), title: 'Forgot Password' },
  { path: 'reset-password', loadComponent: () => import('./features/auth/password-recovery.component').then(m => m.PasswordRecoveryComponent), title: 'Reset Password' },
  { path: '**', redirectTo: '' }
];
