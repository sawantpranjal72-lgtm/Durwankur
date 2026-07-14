import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Order } from '../../core/models';
import { PlatformService } from '../../core/services/platform.service';

type UiOrderStep = { status: string; label: string; description: string; at?: string; completed: boolean; current: boolean };

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DatePipe, FormsModule, RouterLink],
  template: `
<div class="wrap" style="padding:40px 0 72px;">
  <div class="flex justify-between items-center gap-3 mb-7 flex-wrap">
    <div class="flex items-center gap-3">
      <span class="i lg" style="color:var(--c-ink-300);">receipt_long</span>
      <h1 style="font-family:'Syne',sans-serif;font-size:1.8rem;font-weight:800;margin:0;">My Orders</h1>
    </div>
    <a routerLink="/products" class="btn btn-secondary btn-sm"><span class="i sm">storefront</span> Continue Shopping</a>
  </div>

  <div class="card" style="padding:18px 20px;margin-bottom:18px;">
    <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;">
      <div class="input-icon-wrap" style="flex:1;min-width:240px;">
        <span class="i">search</span>
        <input class="input" style="padding-left:42px;" [(ngModel)]="trackQuery" placeholder="Enter order number to track">
      </div>
      <button class="btn btn-primary" [disabled]="trackingLoading() || !trackQuery.trim()" (click)="trackOrder()">
        @if (trackingLoading()) { <div class="spinner white sm"></div> }
        @else { <span class="i sm">local_shipping</span> }
        Track
      </button>
    </div>
    @if (trackingError()) {
      <div style="margin-top:12px;color:var(--c-error);font-size:.84rem;font-weight:700;">{{ trackingError() }}</div>
    }
    @if (trackingResult()) {
      <div style="margin-top:16px;padding:14px;border-radius:var(--r-sm);background:var(--c-ink-50);border:1px solid var(--c-ink-100);">
        <div class="flex justify-between items-center flex-wrap gap-3">
          <div>
            <div style="font-size:.72rem;text-transform:uppercase;font-weight:800;color:var(--c-ink-400);">Tracking Result</div>
            <div style="font-weight:900;color:var(--c-ink-900);">{{ trackingResult()!.orderNumber }}</div>
          </div>
          <span class="chip" [class]="'chip-'+trackingResult()!.status">{{ trackingResult()!.status }}</span>
        </div>
        <div style="margin-top:12px;">
          <ng-container *ngTemplateOutlet="timelineTpl; context: { order: trackingResult() }"></ng-container>
        </div>
      </div>
    }
  </div>

  @if (loading()) {
    <div style="display:flex;flex-direction:column;gap:14px;">
      @for (i of [1,2,3]; track i) {
        <div class="card" style="padding:20px;">
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="skel skel-title"></div>
            <div class="skel skel-text"></div>
            <div class="skel" style="height:48px;border-radius:var(--r-sm);margin-top:8px;"></div>
          </div>
        </div>
      }
    </div>
  } @else if (orders().length === 0) {
    <div class="card" style="padding:80px;text-align:center;border-radius:var(--r-xl);">
      <span class="i" style="font-size:60px;color:var(--c-ink-200);display:block;margin-bottom:16px;">receipt_long</span>
      <h3 style="font-weight:700;color:var(--c-ink-500);margin-bottom:8px;">No orders yet</h3>
      <p class="text-sm text-muted mb-6">Your orders will appear here once you make a purchase</p>
      <a routerLink="/products" class="btn btn-primary"><span class="i sm">storefront</span> Browse Products</a>
    </div>
  } @else {
    <div style="display:flex;flex-direction:column;gap:14px;">
      @for (order of orders(); track order.id) {
        <div class="card overflow-hidden anim-up">
          <!-- Order header -->
          <div style="padding:16px 20px;background:var(--c-ink-50);border-bottom:1px solid var(--c-ink-100);display:flex;flex-wrap:wrap;gap:16px;justify-content:space-between;align-items:center;">
            <div style="display:flex;flex-wrap:wrap;gap:20px;">
              <div>
                <div style="font-size:.65rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--c-ink-400);margin-bottom:3px;">Order ID</div>
                <div style="font-family:monospace;font-weight:700;color:var(--c-brand);font-size:.9rem;">{{ order.orderNumber }}</div>
              </div>
              <div>
                <div style="font-size:.65rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--c-ink-400);margin-bottom:3px;">Placed On</div>
                <div style="font-weight:600;font-size:.875rem;">{{ order.createdAt | date:'d MMM yyyy, h:mm a' }}</div>
              </div>
              <div>
                <div style="font-size:.65rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--c-ink-400);margin-bottom:3px;">Total</div>
                <div class="font-display" style="font-weight:800;font-size:.95rem;color:var(--c-ink-900);">{{ order.totalAmount | currency:'INR':'₹':'1.0-0' }}</div>
              </div>
            </div>
            <div class="flex gap-2 items-center">
              <span class="chip" [class]="'chip-'+order.status">{{ order.status }}</span>
              <button class="btn btn-ghost btn-sm" (click)="toggleExpand(order.id)">
                <span class="i xs">{{ expanded()===order.id ? 'expand_less' : 'expand_more' }}</span>
                {{ expanded()===order.id ? 'Hide' : 'Details' }}
              </button>
            </div>
          </div>

          <!-- Tracking timeline -->
          <div style="padding:20px 24px;border-bottom:1px solid var(--c-ink-100);">
            <div class="flex items-center" style="overflow-x:auto;padding-bottom:4px;">
              @for (step of timelineSteps(order); track step.status; let last = $last) {
                <div class="track-step">
                  <div class="track-dot" [class]="step.current ? 'active' : (step.completed ? 'done' : '')">
                    <span class="i xs" [style.color]="step.completed ? '#fff' : 'var(--c-ink-300)'">{{ iconFor(step.status) }}</span>
                  </div>
                  <div class="track-label" [class]="step.completed ? 'done' : ''">{{ step.label }}</div>
                </div>
                @if (!last) {
                  <div class="track-connector" [class]="step.completed ? 'done' : ''"></div>
                }
              }
            </div>
          </div>

          <!-- Expandable items -->
          @if (expanded() === order.id) {
            <div style="padding:18px 24px;" class="anim-up">
              <div style="font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--c-ink-400);margin-bottom:12px;">Items Ordered</div>
              @for (item of order.items; track item.productId) {
                <div class="flex justify-between items-center" style="padding:10px 0;border-bottom:1px solid var(--c-ink-50);">
                  <div class="flex items-center gap-3">
                    @if (item.imageUrl) {
                      <img [src]="item.imageUrl" [alt]="item.productName" style="width:40px;height:40px;object-fit:cover;border-radius:var(--r-xs);border:1px solid var(--c-ink-100);">
                    }
                    <div>
                      <div style="font-weight:600;font-size:.875rem;">{{ item.productName }}</div>
                      <div class="text-xs text-muted">Qty: {{ item.quantity }} × {{ item.unitPrice | currency:'INR':'₹':'1.0-0' }}</div>
                    </div>
                  </div>
                  <span style="font-weight:700;font-size:.9rem;">{{ item.subtotal | currency:'INR':'₹':'1.0-0' }}</span>
                </div>
              }
              @if (order.shippingAddress) {
                <div style="margin-top:12px;padding:10px 14px;background:var(--c-ink-50);border-radius:var(--r-sm);font-size:.82rem;color:var(--c-ink-500);display:flex;align-items:flex-start;gap:6px;">
                  <span class="i xs" style="margin-top:1px;color:var(--c-ink-400);">location_on</span>{{ order.shippingAddress }}
                </div>
              }
              @if (order.trackingNumber || order.courierName || order.lastStatusNote) {
                <div style="margin-top:10px;padding:10px 14px;background:#eff6ff;border-radius:var(--r-sm);font-size:.82rem;color:#1e3a8a;display:flex;align-items:flex-start;gap:8px;">
                  <span class="i xs" style="margin-top:1px;">local_shipping</span>
                  <div>
                    @if (order.courierName || order.trackingNumber) {
                      <div style="font-weight:700;">{{ order.courierName || 'Courier' }} {{ order.trackingNumber ? '· ' + order.trackingNumber : '' }}</div>
                    }
                    @if (order.estimatedDelivery) { <div>Expected by {{ order.estimatedDelivery | date:'d MMM yyyy' }}</div> }
                    @if (order.lastStatusNote) { <div>{{ order.lastStatusNote }}</div> }
                    @if (order.trackingUrl) { <a [href]="order.trackingUrl" target="_blank" rel="noopener" style="font-weight:700;color:#2563eb;">Track shipment</a> }
                  </div>
                </div>
              }
              @if (timelineSteps(order).length) {
                <div style="margin-top:14px;">
                  <div style="font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--c-ink-400);margin-bottom:10px;">Status History</div>
                  <div style="display:flex;flex-direction:column;gap:8px;">
                    @for (step of timelineSteps(order); track step.status) {
                      <div style="display:flex;gap:10px;align-items:flex-start;font-size:.82rem;">
                        <span class="track-dot" [class]="step.current ? 'active' : (step.completed ? 'done' : '')" style="width:24px;height:24px;min-width:24px;">
                          <span class="i xs" [style.color]="step.completed ? '#fff' : 'var(--c-ink-300)'">{{ iconFor(step.status) }}</span>
                        </span>
                        <div>
                          <div style="font-weight:800;">{{ step.label }}</div>
                          <div style="color:var(--c-ink-500);">{{ step.description }}</div>
                          @if (step.at) { <div style="font-size:.74rem;color:var(--c-ink-400);">{{ step.at | date:'d MMM yyyy, h:mm a' }}</div> }
                        </div>
                      </div>
                    }
                  </div>
                </div>
              }
            </div>
          }
        </div>
      }
    </div>
  }

  <ng-template #timelineTpl let-order="order">
    <div class="flex items-center" style="overflow-x:auto;padding-bottom:4px;">
      @for (step of timelineSteps(order); track step.status; let last = $last) {
        <div class="track-step">
          <div class="track-dot" [class]="step.current ? 'active' : (step.completed ? 'done' : '')">
            <span class="i xs" [style.color]="step.completed ? '#fff' : 'var(--c-ink-300)'">{{ iconFor(step.status) }}</span>
          </div>
          <div class="track-label" [class]="step.completed ? 'done' : ''">{{ step.label }}</div>
        </div>
        @if (!last) {
          <div class="track-connector" [class]="step.completed ? 'done' : ''"></div>
        }
      }
    </div>
  </ng-template>
</div>
  `
})
export class OrdersComponent implements OnInit {
  private platform = inject(PlatformService);
  readonly orders   = signal<Order[]>([]);
  readonly loading  = signal(true);
  readonly expanded = signal<string|null>(null);
  readonly trackingResult = signal<Order|null>(null);
  readonly trackingLoading = signal(false);
  readonly trackingError = signal('');
  trackQuery = '';

  readonly trackSteps = [
    { status:'PAID',      label:'Paid',      icon:'payments' },
    { status:'PACKED',    label:'Packed',    icon:'inventory_2' },
    { status:'SHIPPED',   label:'Shipped',   icon:'local_shipping' },
    { status:'DELIVERED', label:'Delivered', icon:'check_circle' },
  ];

  private readonly ORDER = ['PAID','PACKED','SHIPPED','DELIVERED'];

  ngOnInit(): void {
    this.platform.myOrders().subscribe(p => { this.orders.set(p.content); this.loading.set(false); });
  }

  toggleExpand(id: string): void { this.expanded.update(v => v===id ? null : id); }

  trackOrder(): void {
    const query = this.trackQuery.trim();
    if (!query) return;
    this.trackingLoading.set(true);
    this.trackingError.set('');
    this.platform.trackOrder(query).subscribe({
      next: order => {
        this.trackingResult.set(order);
        this.expanded.set(order.id);
        this.orders.update(list => list.some(item => item.id === order.id) ? list.map(item => item.id === order.id ? order : item) : [order, ...list]);
        this.trackingLoading.set(false);
      },
      error: e => {
        this.trackingResult.set(null);
        this.trackingError.set(e?.error?.message || 'Order not found for this account');
        this.trackingLoading.set(false);
      }
    });
  }

  timelineSteps(order: Order): UiOrderStep[] {
    if (order.timeline?.length) return order.timeline;
    return this.trackSteps.map(step => ({
      ...step,
      description: step.label,
      completed: this.ORDER.indexOf(order.status) >= this.ORDER.indexOf(step.status),
      current: order.status === step.status
    }));
  }

  iconFor(status: string): string {
    return ({
      PENDING_PAYMENT: 'hourglass_top',
      PAID: 'payments',
      PACKED: 'inventory_2',
      SHIPPED: 'local_shipping',
      DELIVERED: 'check_circle',
      CANCELLED: 'cancel',
      REFUNDED: 'currency_exchange'
    } as Record<string, string>)[status] || 'radio_button_checked';
  }
}
