import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy, inject, signal, computed, HostListener } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet, NavigationEnd, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { filter } from 'rxjs';
import { AuthService } from '../core/services/auth.service';
import { PlatformService } from '../core/services/platform.service';
import { AppNotification } from '../core/models';
import { MATERIAL_IMPORTS } from '../shared/material';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RouterLinkActive, RouterOutlet, ...MATERIAL_IMPORTS],
  template: `
    <!-- Announce bar with marquee + social/phone on right -->
    <div class="announce-bar-wrap">
      <div class="announce-marquee-side">
        @if (settings()['announce.text']) {
          <div class="announce-marquee">
            <div class="announce-track">
              <span class="i xs" style="color:var(--c-accent);vertical-align:middle;margin-right:8px;">campaign</span>
              <span>{{ settings()['announce.text'] }}</span>
              &nbsp;&nbsp;&nbsp;•&nbsp;&nbsp;&nbsp;
              <span class="i xs" style="color:var(--c-accent);vertical-align:middle;margin-right:8px;">campaign</span>
              <span>{{ settings()['announce.text'] }}</span>
              &nbsp;&nbsp;&nbsp;•&nbsp;&nbsp;&nbsp;
              <span class="i xs" style="color:var(--c-accent);vertical-align:middle;margin-right:8px;">campaign</span>
              <span>{{ settings()['announce.text'] }}</span>
            </div>
          </div>
        } @else {
          <div class="announce-marquee">
            <div class="announce-track">
              <span class="i xs" style="color:var(--c-accent);vertical-align:middle;margin-right:6px;">campaign</span>
              New mobile repairing batches and repair offers updated every week — Enquire now!
              &nbsp;&nbsp;&nbsp;•&nbsp;&nbsp;&nbsp;
              <span class="i xs" style="color:var(--c-accent);vertical-align:middle;margin-right:6px;">local_offer</span>
              Quality spare parts available — Pan India delivery in 3-5 days
              &nbsp;&nbsp;&nbsp;•&nbsp;&nbsp;&nbsp;
              <span class="i xs" style="color:var(--c-accent);vertical-align:middle;margin-right:6px;">school</span>
              Certified training courses — Enroll today and start your tech career!
            </div>
          </div>
        }
      </div>
      <div class="announce-right hide-mobile">
        <a [href]="settings()['social.youtube'] || '#'" target="_blank" rel="noopener" class="announce-social yt" title="YouTube">
          <svg width="14" height="14" viewBox="0 0 24 24"><path fill="#FF0000" d="M23.5 6.2a3 3 0 00-2.1-2.1C19.5 3.7 12 3.7 12 3.7s-7.5 0-9.4.5A3 3 0 00.5 6.2 31 31 0 000 12a31 31 0 00.5 5.8 3 3 0 002.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 002.1-2.1A31 31 0 0024 12a31 31 0 00-.5-5.8z"/><polygon fill="#fff" points="9.7,15.5 15.8,12 9.7,8.5"/></svg>
          YouTube
        </a>
        <a [href]="settings()['social.instagram'] || '#'" target="_blank" rel="noopener" class="announce-social ig" title="Instagram">
          <svg width="14" height="14" viewBox="0 0 24 24"><defs><radialGradient id="igAnn" cx="30%" cy="107%" r="150%"><stop offset="0%" stop-color="#fdf497"/><stop offset="45%" stop-color="#fd5949"/><stop offset="60%" stop-color="#d6249f"/><stop offset="90%" stop-color="#285AEB"/></radialGradient></defs><path fill="url(#igAnn)" d="M12 2.2c3.2 0 3.6 0 4.9.1 3.3.2 4.8 1.7 5 5 .1 1.3.1 1.6.1 4.7s0 3.4-.1 4.7c-.2 3.3-1.7 4.8-5 5-1.3.1-1.6.1-4.9.1s-3.6 0-4.9-.1c-3.3-.2-4.8-1.7-5-5C2 15.6 2 15.3 2 12s0-3.4.1-4.7c.2-3.3 1.7-4.8 5-5C8.4 2.2 8.8 2.2 12 2.2zm0-2.2C8.7 0 8.3 0 7.1.1 2.7.3.3 2.7.1 7.1 0 8.3 0 8.7 0 12s0 3.7.1 4.9C.3 21.3 2.7 23.7 7.1 23.9 8.3 24 8.7 24 12 24s3.7 0 4.9-.1c4.4-.2 6.8-2.6 7-7 .1-1.2.1-1.6.1-4.9s0-3.7-.1-4.9C23.7 2.7 21.3.3 16.9.1 15.7 0 15.3 0 12 0zm0 5.8a6.2 6.2 0 100 12.4A6.2 6.2 0 0012 5.8zm0 10.2a4 4 0 110-8 4 4 0 010 8zm6.4-11.8a1.4 1.4 0 100 2.8 1.4 1.4 0 000-2.8z"/></svg>
          Instagram
        </a>
        <a [href]="'tel:' + (settings()['contact.phone.primary'] || '9028770001')" class="announce-phone">
          <span class="i xs">call</span>{{ settings()['contact.phone.primary'] || '90287 70001' }}
        </a>
        <a [href]="'tel:' + (settings()['contact.phone.secondary'] || '9823277619')" class="announce-phone">
          <span class="i xs">call</span>{{ settings()['contact.phone.secondary'] || '98232 77619' }}
        </a>
      </div>
    </div>

    <!-- NAVBAR -->
    <header class="navbar">
      <!-- Logo -->
      <a routerLink="/"
        class="flex items-center gap-3" style="text-decoration:none;flex-shrink:0;margin-right:8px;cursor:pointer;">
        <img src="assets/durwankur-logo.jpg" alt="Durwankur Mobile Training Center" class="brand-logo"
             onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"
             style="pointer-events:none;">
        <span style="display:none;align-items:center;gap:6px;font-weight:800;font-size:.9rem;color:inherit;">
          <span class="material-symbols-rounded" style="color:var(--c-brand);">phone_android</span>
          Durwankur
        </span>
      </a>

      <!-- Desktop nav -->
      <nav class="flex items-center gap-1 hide-mobile" style="flex:1;">
        @for (link of navLinks; track link.path) {
          <a [routerLink]="link.path" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: link.path === '/' }" class="nav-link">{{ link.label }}</a>
        }
        @if (auth.isStaff()) {
          <a routerLink="/admin" routerLinkActive="active" class="nav-link text-brand" style="font-weight:700;">
            <span class="i xs" style="margin-right:2px;vertical-align:middle;">admin_panel_settings</span>Admin
          </a>
        }
      </nav>

      <div class="flex items-center gap-2" style="margin-left:auto;">
        <!-- Social/phone moved to announce bar -->

        <!-- Language Switcher -->
<!-- Search -->
        <button class="btn btn-ghost btn-icon hide-mobile" (click)="searchOpen.set(true)" title="Search">
          <span class="i sm">search</span>
        </button>

        <!-- Notifications -->
        @if (auth.isLoggedIn()) {
          <button class="btn btn-ghost btn-icon relative" (click)="toggleNotifications($event)" title="Notifications">
            <span class="i sm" [class.bell-ring]="unread() > 0">notifications</span>
            @if (unread() > 0) {
              <span class="bell-badge inquiry-badge-pulse" style="position:absolute;top:5px;right:5px;">{{ unread() > 9 ? '9+' : unread() }}</span>
            }
          </button>

          <!-- Inquiry panel icon for admin/staff -->
          @if (auth.isStaff()) {
            <button class="btn btn-ghost btn-icon relative" (click)="inqOpen.set(!inqOpen()); notiOpen.set(false)" title="Contact Inquiries">
              <span class="i sm" [class.bell-ring]="unresolvedInquiries() > 0">contact_mail</span>
              @if (unresolvedInquiries() > 0) {
                <span class="bell-badge inquiry-badge-pulse" style="position:absolute;top:5px;right:5px;background:var(--c-accent);">{{ unresolvedInquiries() > 9 ? '9+' : unresolvedInquiries() }}</span>
              }
            </button>
          }
        }

        <!-- Cart -->
        <a routerLink="/cart" class="btn btn-ghost btn-icon relative" title="Cart">
          <span class="i sm">shopping_cart</span>
          @if (cartCount() > 0) {
            <span style="position:absolute;top:5px;right:5px;background:var(--c-accent);color:#fff;border-radius:50%;width:16px;height:16px;font-size:.58rem;font-weight:800;display:grid;place-items:center;">{{ cartCount() }}</span>
          }
        </a>

        <!-- User -->
        @if (auth.isLoggedIn()) {
          <button [matMenuTriggerFor]="userMenu" class="flex items-center gap-2 btn btn-ghost" style="padding:4px 8px;border-radius:var(--r-sm);">
            <div class="avatar sm">{{ initials() }}</div>
            <span class="hide-mobile text-sm" style="font-weight:600;color:var(--c-ink-700);">{{ firstName() }}</span>
            <span class="i xs" style="color:var(--c-ink-400);">expand_more</span>
          </button>
          <mat-menu #userMenu="matMenu">
            <div style="padding:14px 16px;border-bottom:1px solid var(--c-ink-100);min-width:220px;">
              <div style="font-weight:700;font-size:.9rem;">{{ auth.user()?.fullName }}</div>
              <div style="font-size:.75rem;color:var(--c-ink-400);margin-top:2px;">{{ auth.user()?.email }}</div>
              <span class="badge badge-brand" style="margin-top:6px;">{{ auth.user()?.role }}</span>
            </div>
            <a mat-menu-item routerLink="/profile"><span class="i sm" style="margin-right:10px;">person</span>My Profile</a>
            <a mat-menu-item routerLink="/orders"><span class="i sm" style="margin-right:10px;">receipt_long</span>My Orders</a>
            <a mat-menu-item routerLink="/repairs"><span class="i sm" style="margin-right:10px;">build</span>My Repairs</a>
            <a mat-menu-item routerLink="/courses/my"><span class="i sm" style="margin-right:10px;">school</span>My Courses</a>
            @if (auth.isStaff()) {
              <mat-divider></mat-divider>
              <a mat-menu-item routerLink="/admin"><span class="i sm" style="margin-right:10px;">dashboard</span>Admin Panel</a>
            }
            <mat-divider></mat-divider>
            <button mat-menu-item (click)="auth.logout()"><span class="i sm" style="margin-right:10px;">logout</span>Sign Out</button>
          </mat-menu>
        } @else {
          <a routerLink="/login" class="btn btn-ghost btn-sm hide-mobile">Sign In</a>
          <a routerLink="/register" class="btn btn-primary btn-sm hide-mobile">Get Started</a>
        }

        <!-- Mobile menu burger -->
        <button class="btn btn-ghost btn-icon show-mobile-flex" (click)="drawerOpen.set(true)">
          <span class="i sm">menu</span>
        </button>
      </div>
    </header>

    <!-- NOTIFICATIONS -->
    @if (notiOpen()) {
      <div class="noti-backdrop" (click)="notiOpen.set(false)"></div>
      <section class="noti-panel anim-up" (click)="$event.stopPropagation()">
        <div class="noti-head">
          <div>
            <h3>Notifications</h3>
            <p>{{ unread() }} unread update{{ unread() === 1 ? '' : 's' }}</p>
          </div>
          <div class="flex items-center gap-2">
            @if (unread() > 0) {
              <button class="btn btn-ghost btn-xs" (click)="markAllNotificationsRead()">Mark all read</button>
            }
            <button class="btn btn-ghost btn-icon btn-sm" (click)="notiOpen.set(false)">
              <span class="i xs">close</span>
            </button>
          </div>
        </div>

        <div class="noti-list">
          @if (notiLoading()) {
            @for (i of [1,2,3]; track i) {
              <div class="noti-item">
                <div class="skel" style="width:34px;height:34px;border-radius:50%;"></div>
                <div style="flex:1;">
                  <div class="skel skel-title" style="width:70%;"></div>
                  <div class="skel skel-text" style="width:90%;margin-top:8px;"></div>
                </div>
              </div>
            }
          } @else if (notifications().length === 0) {
            <div class="empty-state" style="padding:38px 20px;">
              <span class="i">notifications_none</span>
              <h3>No notifications</h3>
              <p>Important updates will appear here.</p>
            </div>
          } @else {
            @for (notification of notifications(); track notification.id) {
              <button class="noti-item" [class.unread]="!notification.read" (click)="openNotification(notification)">
                <span class="noti-icon"><span class="i sm">{{ notificationIcon(notification.type) }}</span></span>
                <span style="flex:1;min-width:0;text-align:left;">
                  <span class="noti-title">{{ notification.title }}</span>
                  <span class="noti-message">{{ notification.message }}</span>
                  <span class="noti-time">{{ notification.createdAt | date:'d MMM, h:mm a' }}</span>
                </span>
                @if (!notification.read) {
                  <span class="noti-dot"></span>
                }
              </button>
            }
          }
        </div>
      </section>
    }

    <!-- INQUIRY PANEL (admin only) -->
    @if (inqOpen()) {
      <div class="noti-backdrop" (click)="inqOpen.set(false)"></div>
      <section class="noti-panel anim-up" style="width:420px;max-width:95vw;" (click)="$event.stopPropagation()">
        <div class="noti-head">
          <div>
            <h3>Contact Inquiries</h3>
            <p>{{ unresolvedInquiries() }} unresolved</p>
          </div>
          <div class="flex items-center gap-2">
            <a routerLink="/admin" [queryParams]="{tab:'inquiries'}" class="btn btn-ghost btn-xs" (click)="inqOpen.set(false)">
              View All
            </a>
            <button class="btn btn-ghost btn-icon btn-sm" (click)="inqOpen.set(false)">
              <span class="i sm">close</span>
            </button>
          </div>
        </div>
        <div class="noti-body">
          @if (recentInquiries().length === 0) {
            <div style="padding:32px;text-align:center;color:#94a3b8;">
              <span class="i" style="font-size:2rem;display:block;margin-bottom:8px;">mark_email_read</span>
              No unresolved inquiries
            </div>
          }
          @for (q of recentInquiries(); track q.id) {
            <div class="noti-item" [class.unread]="!q.read" style="cursor:default;border-left:3px solid {{ q.resolved ? '#16a34a' : '#ef4444' }};">
              <div class="noti-icon" style="background:#fee2e2;">
                <span class="i sm" style="color:#ef4444;">contact_mail</span>
              </div>
              <div class="noti-text" style="flex:1;">
                <div style="font-weight:700;font-size:.84rem;">{{ q.name }}
                  @if (!q.read) { <span style="background:#fef08a;color:#854d0e;font-size:.6rem;font-weight:700;padding:1px 5px;border-radius:6px;margin-left:4px;">NEW</span> }
                </div>
                <div style="font-size:.78rem;color:#64748b;margin-top:1px;">{{ q.subject }}</div>
                <div style="font-size:.75rem;color:#94a3b8;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:260px;">{{ q.message }}</div>
                <div style="font-size:.7rem;color:#cbd5e1;margin-top:4px;">{{ q.createdAt | date:'d MMM, h:mm a' }}</div>
                <div style="display:flex;gap:6px;margin-top:8px;">
                  @if (!q.resolved) {
                    <a routerLink="/admin" [queryParams]="{tab:'inquiries'}" class="btn btn-xs btn-primary" (click)="inqOpen.set(false)" style="font-size:.7rem;">
                      Reply
                    </a>
                  }
                  <span class="chip" [class]="q.resolved ? 'chip-ACTIVE' : 'chip-SUSPENDED'" style="font-size:.65rem;">
                    {{ q.resolved ? 'Resolved' : 'Open' }}
                  </span>
                </div>
              </div>
            </div>
          }
        </div>
      </section>
    }

    <!-- MOBILE DRAWER -->
    @if (drawerOpen()) {
      <div class="drawer-backdrop" (click)="drawerOpen.set(false)"></div>
      <nav class="mobile-drawer open">
        <div style="padding:20px;border-bottom:1px solid var(--c-ink-100);display:flex;align-items:center;justify-content:space-between;">
          <div class="flex items-center gap-3">
            <img src="assets/durwankur-logo.jpg" alt="Durwankur Mobile Training Center" class="brand-logo" style="height:42px;max-width:220px;"
              onerror="this.style.display='none'">
          </div>
          <button class="btn btn-ghost btn-icon btn-sm" (click)="drawerOpen.set(false)">
            <span class="i sm">close</span>
          </button>
        </div>

        @if (auth.isLoggedIn()) {
          <div style="padding:16px 20px;background:var(--c-ink-50);border-bottom:1px solid var(--c-ink-100);display:flex;align-items:center;gap:12px;">
            <div class="avatar md">{{ initials() }}</div>
            <div>
              <div style="font-weight:700;font-size:.875rem;">{{ auth.user()?.fullName }}</div>
              <div style="font-size:.75rem;color:var(--c-ink-400);">{{ auth.user()?.email }}</div>
            </div>
          </div>
        }

        <div style="padding:12px 8px;flex:1;">
          @for (link of navLinks; track link.path) {
            <a [routerLink]="link.path" (click)="drawerOpen.set(false)" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: link.path === '/' }"
               style="display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:var(--r-sm);margin-bottom:2px;text-decoration:none;color:var(--c-ink-700);font-weight:500;font-size:.9rem;transition:all var(--t-fast);">
              <span class="i sm" style="color:var(--c-ink-400);">{{ link.icon }}</span>
              {{ link.label }}
            </a>
          }
          @if (auth.isStaff()) {
            <a routerLink="/admin" (click)="drawerOpen.set(false)"
               style="display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:var(--r-sm);margin-bottom:2px;text-decoration:none;color:var(--c-brand);font-weight:700;font-size:.9rem;background:var(--c-brand-light);">
              <span class="i sm">admin_panel_settings</span>Admin Panel
            </a>
          }
        </div>

        <div style="padding:16px;border-top:1px solid var(--c-ink-100);">
          @if (auth.isLoggedIn()) {
            <button class="btn btn-ghost w-full justify-center" (click)="auth.logout();drawerOpen.set(false)" style="color:var(--c-error);">
              <span class="i sm">logout</span> Sign Out
            </button>
          } @else {
            <div class="flex flex-col gap-2">
              <a routerLink="/login" (click)="drawerOpen.set(false)" class="btn btn-ghost w-full justify-center">Sign In</a>
              <a routerLink="/register" (click)="drawerOpen.set(false)" class="btn btn-primary w-full justify-center">Get Started</a>
            </div>
          }
        </div>
      </nav>
    }

    <!-- SEARCH MODAL -->
    @if (searchOpen()) {
      <div class="overlay" (click)="searchOpen.set(false)">
        <div style="width:100%;max-width:580px;background:var(--c-white);border-radius:var(--r-xl);box-shadow:var(--sh-xl);overflow:hidden;animation:scale-in .2s ease;" (click)="$event.stopPropagation()">
          <div style="display:flex;align-items:center;gap:12px;padding:16px 20px;border-bottom:1px solid var(--c-ink-100);">
            <span class="i" style="color:var(--c-ink-400);">search</span>
            <input style="flex:1;border:none;outline:none;font-size:1rem;font-family:inherit;color:var(--c-ink-900);" placeholder="Search products, repairs, courses..." [(ngModel)]="searchQ" (input)="doSearch()" autofocus>
            <kbd style="font-size:.72rem;background:var(--c-ink-100);color:var(--c-ink-500);padding:3px 8px;border-radius:5px;font-family:monospace;">ESC</kbd>
            <button class="btn btn-ghost btn-icon btn-sm" (click)="searchOpen.set(false)"><span class="i xs">close</span></button>
          </div>
          @if (searchQ.length >= 2) {
            <div style="max-height:380px;overflow-y:auto;">
              @for (cat of searchResults; track cat.label) {
                <div style="padding:10px 20px 4px;font-size:.68rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--c-ink-400);">{{ cat.label }}</div>
                @for (r of cat.items; track r.label) {
                  <a [routerLink]="r.link" (click)="searchOpen.set(false)"
                     style="display:flex;align-items:center;gap:12px;padding:11px 20px;text-decoration:none;color:var(--c-ink-900);transition:background var(--t-fast);"
                     onmouseover="this.style.background='var(--c-ink-50)'" onmouseout="this.style.background=''">
                    <div class="icon-box icon-box-slate sm"><span class="i xs">{{ r.icon }}</span></div>
                    <span style="font-size:.875rem;font-weight:500;">{{ r.label }}</span>
                    <span class="i xs ml-auto" style="color:var(--c-ink-300);">arrow_forward</span>
                  </a>
                }
              }
            </div>
          } @else {
            <div style="padding:36px;text-align:center;color:var(--c-ink-400);">
              <span class="i xl" style="display:block;margin-bottom:10px;color:var(--c-ink-200);">search</span>
              <p style="font-size:.875rem;">Type to search across products, repairs and courses</p>
              <div class="flex gap-2 justify-center flex-wrap" style="margin-top:16px;">
                @for (s of quickLinks; track s.label) {
                  <a [routerLink]="s.link" (click)="searchOpen.set(false)" class="btn btn-ghost btn-sm" style="font-size:.78rem;">{{ s.label }}</a>
                }
              </div>
            </div>
          }
        </div>
      </div>
    }

    <!-- PAGE CONTENT -->
    <main style="min-height:calc(100dvh - var(--nav-h) - 1px);">
      <router-outlet />
    </main>

    <!-- FOOTER -->
    <footer class="footer">
      <div class="wrap" style="padding:60px 0 0;">
        <div style="display:grid;grid-template-columns:1.4fr 1fr 1fr 1.2fr;gap:40px;margin-bottom:52px;">
          <!-- Brand -->
          <div>
            <div class="flex items-center gap-3 mb-4">
              <img src="assets/durwankur-logo.jpg" alt="Durwankur Mobile Training Center" class="brand-logo" style="height:58px;max-width:280px;"
                   onerror="this.style.display='none'">
            </div>
            <p style="font-size:.84rem;line-height:1.75;max-width:260px;margin-bottom:20px;">{{ settings()['brand.footer.description'] || "Professional mobile repair training, repair support, and parts guidance from Pune." }}</p>
            <div class="flex gap-2">
              @for (s of socials; track s.key) {
                <a [href]="settings()[s.key] || '#'" target="_blank" class="btn btn-ghost btn-icon btn-sm"
                   style="color:rgba(255,255,255,.4);border:1px solid rgba(255,255,255,.1);" [title]="s.label">
                  <span class="i xs">{{ s.icon }}</span>
                </a>
              }
            </div>
          </div>

          @for (group of footerGroups; track group.title) {
            <div>
              <h4 style="font-size:.78rem;font-weight:700;color:#fff;letter-spacing:.06em;text-transform:uppercase;margin-bottom:16px;">{{ group.title }}</h4>
              <ul style="list-style:none;display:flex;flex-direction:column;gap:10px;">
                @for (link of group.links; track link.label) {
                  <li><a [routerLink]="link.path" class="footer-link">{{ link.label }}</a></li>
                }
              </ul>
            </div>
          }

          <!-- Contact col -->
          <div>
            <h4 style="font-size:.78rem;font-weight:700;color:#fff;letter-spacing:.06em;text-transform:uppercase;margin-bottom:16px;">Contact</h4>
            <div style="display:flex;flex-direction:column;gap:10px;">
              @for (c of contactItems(); track c.label) {
                <div class="flex items-start gap-2">
                  <span class="i xs" style="color:var(--c-brand);margin-top:1px;flex-shrink:0;">{{ c.icon }}</span>
                  <span style="font-size:.84rem;line-height:1.5;">{{ c.value }}</span>
                </div>
              }
            </div>
          </div>
        </div>

        <div style="border-top:1px solid rgba(255,255,255,.07);padding:20px 0;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;font-size:.78rem;color:rgba(255,255,255,.3);">
          <span>© {{ year }} {{ settings()['brand.name'] || 'Durwankur Mobile Training Center' }}. All rights reserved.</span>
          <div class="flex items-center gap-4">
            <span>Made with ❤️ in India</span>
            <span style="color:rgba(255,255,255,.1);">|</span>
            <span>Secured by Razorpay</span>
          </div>
        </div>
      </div>
    </footer>
  `,
  styles: [`
    .noti-backdrop {
      position: fixed;
      inset: 0;
      z-index: 180;
      background: transparent;
    }
    .noti-panel {
      position: fixed;
      top: calc(var(--nav-h) + 10px);
      right: 18px;
      z-index: 220;
      width: min(390px, calc(100vw - 24px));
      max-height: min(560px, calc(100dvh - var(--nav-h) - 24px));
      background: var(--c-page-bg);
      border: 1px solid #dbeafe;
      border-radius: 16px;
      box-shadow: 0 22px 56px rgba(15,23,42,.18), 0 8px 18px rgba(37,99,235,.08);
      overflow: hidden;
    }
    .noti-head {
      padding: 16px 16px 12px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      border-bottom: 1px solid #dbeafe;
      background: rgba(255,255,255,.72);
    }
    .noti-head h3 {
      margin: 0;
      font-size: .98rem;
      font-weight: 850;
      color: var(--c-ink-900);
    }
    .noti-head p {
      margin: 2px 0 0;
      font-size: .76rem;
      color: var(--c-ink-500);
    }
    .noti-list {
      max-height: 460px;
      overflow-y: auto;
      padding: 8px;
    }
    .noti-item {
      width: 100%;
      border: 0;
      background: transparent;
      border-radius: 12px;
      padding: 11px;
      display: flex;
      align-items: flex-start;
      gap: 10px;
      color: var(--c-ink-700);
      text-decoration: none;
      position: relative;
      transition: background var(--t-fast), transform var(--t-fast);
    }
    .noti-item:hover {
      background: #fff;
      transform: translateY(-1px);
    }
    .noti-item.unread {
      background: rgba(255,255,255,.8);
      box-shadow: inset 3px 0 0 var(--c-brand);
    }
    .noti-icon {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      display: grid;
      place-items: center;
      flex-shrink: 0;
      color: var(--c-brand);
      background: var(--c-brand-light);
    }
    .noti-title,
    .noti-message,
    .noti-time {
      display: block;
    }
    .noti-title {
      font-size: .84rem;
      font-weight: 800;
      color: var(--c-ink-900);
      line-height: 1.35;
    }
    .noti-message {
      margin-top: 3px;
      font-size: .76rem;
      color: var(--c-ink-500);
      line-height: 1.45;
    }
    .noti-time {
      margin-top: 6px;
      font-size: .68rem;
      color: var(--c-ink-400);
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: .04em;
    }
    .noti-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--c-error);
      margin-top: 6px;
      flex-shrink: 0;
    }
    @media (max-width: 768px) {
      .noti-panel {
        left: 12px;
        right: 12px;
        width: auto;
      }
      .footer .wrap > div:first-child { grid-template-columns: 1fr 1fr !important; }
    }
    @media (max-width: 480px) {
      .footer .wrap > div:first-child { grid-template-columns: 1fr !important; }
    }
  `]
})
export class AppShellComponent implements OnInit, OnDestroy {
  readonly auth     = inject(AuthService);
  private  platform = inject(PlatformService);
  private  router   = inject(Router);

  readonly settings  = signal<Record<string,string>>({});
  readonly drawerOpen= signal(false);
  readonly searchOpen= signal(false);
  readonly notiOpen  = signal(false);
  readonly inqOpen   = signal(false);
  readonly recentInquiries = signal<import('../core/models').ContactInquiry[]>([]);
  readonly notiLoading = signal(false);
  readonly notifications = signal<AppNotification[]>([]);
  readonly cartCount = signal(0);
  readonly unread               = signal(0);
  readonly unresolvedInquiries  = signal(0);
  readonly year                 = new Date().getFullYear();
  searchQ = '';
  searchResults: {label:string;items:{icon:string;label:string;link:string}[]}[] = [];

  readonly initials  = computed(() => (this.auth.user()?.fullName||'U').split(' ').map((n:string)=>n[0]).join('').toUpperCase().slice(0,2));
  readonly firstName = computed(() => (this.auth.user()?.fullName||'').split(' ')[0]);

  navigateHome(event: Event): void {
    event.preventDefault();
    void this.router.navigate(['/']);
  }

  isAdminOrStaff(): boolean {
    return this.auth.isStaff();
  }

  goToInquiries(): void {
    this.router.navigate(['/admin'], { queryParams: { tab: 'inquiries' } });
    // Reset the badge immediately on click
    this.unresolvedInquiries.set(0);
  }

  readonly navLinks = [
    { path:'/',         label:'Home',                icon:'home' },
    { path:'/courses',  label:'Training',            icon:'school' },
    { path:'/repairs',  label:'Repair',              icon:'build' },
    { path:'/products', label:'Parts',               icon:'storefront' },
    { path:'/gallery',  label:'Gallery',             icon:'photo_library' },
    { path:'/contact',  label:'Contact',             icon:'mail' },
  ];

  readonly quickLinks = [
    { label:'Browse Parts', link:'/products' },
    { label:'Book Repair',  link:'/repairs' },
    { label:'Courses',      link:'/courses' },
  ];

  readonly socials = [
    { key:'social.whatsapp.primary', icon:'chat',       label:'WhatsApp' },
    { key:'social.instagram',        icon:'camera_alt', label:'Instagram' },
    { key:'social.youtube',          icon:'smart_display', label:'YouTube' },
  ];

  readonly footerGroups = [
    { title:'Services', links:[
      {path:'/products', label:'Spare Parts'},
      {path:'/courses',  label:'Training Courses'},
      {path:'/repairs',  label:'Repair Booking'},
    ]},
    { title:'Account', links:[
      {path:'/login',      label:'Sign In'},
      {path:'/register',   label:'Create Account'},
      {path:'/orders',     label:'Track Orders'},
      {path:'/repairs',    label:'Track Repairs'},
    ]},
  ];

  readonly contactItems = computed(()=>[
    { label:'Phone',   icon:'call',        value: this.settings()['contact.phone.primary']||'+91 90287 70001' },
    { label:'Email',   icon:'mail',        value: this.settings()['contact.email']||'info@durwankurtraining.in' },
    { label:'Address', icon:'location_on', value: this.settings()['contact.address']||'Pune, Maharashtra' },
  ]);

  ngOnInit(): void {
    this.platform.publicSettings().subscribe(v => this.settings.set(v.settings));
    if (this.auth.isLoggedIn()) {
      this.platform.cart().subscribe(c => this.cartCount.set(c?.itemCount ?? 0));
      this.platform.unreadCount().subscribe(v => this.unread.set(v.count));
      if (this.auth.isStaff()) {
        this.platform.dashboard().subscribe({
          next: m => this.unresolvedInquiries.set(m.unresolvedInquiries || 0),
          error: () => {}
        });
      }
    }
    // Close drawer on route change; refresh cart count and unread on navigation
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => {
      this.drawerOpen.set(false);
      this.searchOpen.set(false);
      this.notiOpen.set(false);
      this.inqOpen.set(false);
      if (this.auth.isLoggedIn()) {
        // Refresh cart count so badge stays in sync after checkout
        this.platform.cart().subscribe(c => this.cartCount.set(c?.itemCount ?? 0));
        // Refresh unread notification count
        this.platform.unreadCount().subscribe(v => this.unread.set(v.count));
        // Refresh inquiry count for staff
        if (this.auth.isStaff()) {
          this.platform.dashboard().subscribe({
            next: m => {
              this.unresolvedInquiries.set(m.unresolvedInquiries || 0);
              // Pre-load last 10 inquiries for the inquiry panel
              this.platform.adminContactInquiries({ size: 10 }).subscribe({
                next: p => this.recentInquiries.set(p.content),
                error: () => {}
              });
            },
            error: () => {}
          });
        }
      }
    });
  }

  ngOnDestroy(): void {}

  doSearch(): void {
    const q = this.searchQ.toLowerCase().trim();
    if (q.length < 2) { this.searchResults = []; return; }
    this.searchResults = [{
      label: 'Quick Links',
      items: [
        { icon:'storefront', label:`Products matching "${this.searchQ}"`, link:`/products?q=${q}` },
        { icon:'build',      label:`Book repair for "${this.searchQ}"`,   link:'/repairs' },
        { icon:'school',     label:`Courses matching "${this.searchQ}"`,  link:`/courses?q=${q}` },
      ]
    }];
  }

  toggleNotifications(event: Event): void {
    event.stopPropagation();
    const next = !this.notiOpen();
    this.notiOpen.set(next);
    this.inqOpen.set(false);
    if (next) {
      this.loadNotifications();
      // Auto-mark-all-read after a short delay so admin sees them first
      if (this.unread() > 0) {
        setTimeout(() => {
          this.platform.markAllRead().subscribe({
            next: () => {
              this.notifications.update(list => list.map(n => ({...n, read: true})));
              this.unread.set(0);
            },
            error: () => {}
          });
        }, 2500);
      }
    }
  }

  loadNotifications(): void {
    if (!this.auth.isLoggedIn()) return;
    this.notiLoading.set(true);
    // NOTE: We intentionally do NOT reload unresolvedInquiries here
    // so that clicking the inquiry bell (goToInquiries) can reset it to 0
    // and it won't be overwritten by a background fetch.
    // The count refreshes on the next navigation event.

    this.platform.notifications({ size: 10 }).subscribe({
      next: page => {
        // Contact inquiries have their own dedicated panel — exclude them from the main notification bell
        this.notifications.set(page.content.filter(n => n.type !== 'CONTACT_INQUIRY'));
        this.notiLoading.set(false);
      },
      error: () => {
        this.notifications.set([]);
        this.notiLoading.set(false);
      }
    });
  }

  openNotification(notification: AppNotification): void {
    const target = this.notificationRoute(notification.type);
    const navigate = () => {
      this.notiOpen.set(false);
      this.router.navigateByUrl(target);
    };
    if (notification.read) {
      navigate();
      return;
    }
    this.platform.markNotificationRead(notification.id).subscribe({
      next: () => {
        this.notifications.update(list => list.map(item => item.id === notification.id ? { ...item, read: true } : item));
        this.unread.update(count => Math.max(0, count - 1));
        navigate();
      },
      error: navigate
    });
  }

  markAllNotificationsRead(): void {
    this.platform.markAllRead().subscribe(() => {
      this.notifications.update(list => list.map(item => ({ ...item, read: true })));
      this.unread.set(0);
    });
  }

  notificationIcon(type: string): string {
    return ({
      ORDER_PLACED: 'receipt_long',
      PAYMENT_SUCCESS: 'payments',
      PAYMENT_FAILED: 'error',
      REPAIR_UPDATE: 'build',
      COURSE_ENROLLMENT: 'school',
      CONTACT_INQUIRY: 'mark_email_unread',
      SYSTEM: 'info'
    } as Record<string, string>)[type] || 'notifications';
  }

  private notificationRoute(type: string): string {
    return ({
      ORDER_PLACED: '/orders',
      PAYMENT_SUCCESS: '/orders',
      PAYMENT_FAILED: '/orders',
      REPAIR_UPDATE: '/repairs',
      COURSE_ENROLLMENT: '/courses/my',
      CONTACT_INQUIRY: '/admin?tab=inquiries',
      SYSTEM: '/profile'
    } as Record<string, string>)[type] || '/profile';
  }

  @HostListener('document:keydown.escape') onEsc() {
    this.searchOpen.set(false);
    this.drawerOpen.set(false);
    this.notiOpen.set(false);
  }
}