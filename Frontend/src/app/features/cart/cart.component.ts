import { CommonModule, CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Cart, PaymentOrder } from '../../core/models';
import { PlatformService } from '../../core/services/platform.service';
import { AuthService } from '../../core/services/auth.service';

declare const Razorpay: any;

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, FormsModule, RouterLink],
  template: `
<div class="wrap" style="padding:40px 0 72px;">
  <div class="flex items-center gap-3 mb-7">
    <span class="i lg" style="color:var(--c-ink-300);">shopping_cart</span>
    <h1 style="font-family:'Syne',sans-serif;font-size:1.8rem;font-weight:800;margin:0;">Shopping Cart</h1>
    @if (cart()?.itemCount) {
      <span class="badge badge-brand">{{ cart()!.itemCount }} items</span>
    }
  </div>

  @if (!cart() || cart()!.items.length===0) {
    <div class="card" style="padding:80px 40px;text-align:center;border-radius:var(--r-xl);">
      <span class="i" style="font-size:64px;color:var(--c-ink-200);display:block;margin-bottom:20px;">shopping_cart</span>
      <h3 style="font-weight:700;color:var(--c-ink-500);margin-bottom:8px;">Your cart is empty</h3>
      <p class="text-muted text-sm mb-6">Browse our store and add items to get started</p>
      <a routerLink="/products" class="btn btn-primary"><span class="i sm">storefront</span> Browse Products</a>
    </div>
  } @else {
    <div style="display:grid;grid-template-columns:1fr 380px;gap:24px;align-items:start;" class="stack-mobile">

      <!-- Items -->
      <div style="display:flex;flex-direction:column;gap:12px;">
        @for (item of cart()!.items; track item.id) {
          <div class="card" style="padding:16px;display:flex;gap:14px;align-items:center;">
            <div style="width:72px;height:72px;background:var(--c-ink-50);border-radius:var(--r-sm);overflow:hidden;flex-shrink:0;border:1px solid var(--c-ink-100);display:grid;place-items:center;">
              @if (item.imageUrl) {
                <img [src]="item.imageUrl" [alt]="item.name" style="width:100%;height:100%;object-fit:cover;">
              } @else {
                <span class="i" style="color:var(--c-ink-200);">inventory_2</span>
              }
            </div>
            <div style="flex:1;min-width:0;">
              <div style="font-weight:700;font-size:.9rem;margin-bottom:3px;" class="truncate">{{ item.name }}</div>
              <div class="text-xs text-muted">Unit: {{ item.unitPrice | currency:'INR':'₹':'1.0-0' }}</div>
            </div>
            <!-- Qty control -->
            <div class="flex items-center gap-2">
              <button class="btn btn-ghost btn-icon btn-xs" (click)="updateQty(item.id, item.quantity-1)" [disabled]="item.quantity<=1"
                      style="border:1px solid var(--c-ink-200);border-radius:50%;">
                <span class="i xs">remove</span>
              </button>
              <span style="min-width:24px;text-align:center;font-weight:800;font-size:.9rem;">{{ item.quantity }}</span>
              <button class="btn btn-ghost btn-icon btn-xs" (click)="updateQty(item.id, item.quantity+1)"
                      style="border:1px solid var(--c-ink-200);border-radius:50%;">
                <span class="i xs">add</span>
              </button>
            </div>
            <div style="min-width:80px;text-align:right;">
              <div class="font-display" style="font-size:1rem;font-weight:800;">{{ item.subtotal | currency:'INR':'₹':'1.0-0' }}</div>
            </div>
            <button class="btn btn-ghost btn-icon btn-xs" (click)="removeItem(item.id)" style="color:var(--c-error);flex-shrink:0;">
              <span class="i xs">delete_outline</span>
            </button>
          </div>
        }

        <div class="flex justify-between" style="padding-top:4px;">
          <a routerLink="/products" class="btn btn-ghost btn-sm"><span class="i xs">arrow_back</span> Continue Shopping</a>
          <button class="btn btn-ghost btn-sm" (click)="clearCart()" style="color:var(--c-error);">
            <span class="i xs">delete_sweep</span> Clear Cart
          </button>
        </div>
      </div>

      <!-- Summary -->
      <div style="position:sticky;top:calc(var(--nav-h)+16px);">
        <div class="card-lifted" style="padding:24px;border-radius:var(--r-xl);margin-bottom:14px;">
          <h3 style="font-family:'Syne',sans-serif;font-weight:800;margin-bottom:18px;font-size:1rem;">Order Summary</h3>

          <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:18px;">
            <div class="flex justify-between text-sm">
              <span class="text-muted">Subtotal ({{ cart()!.itemCount }} items)</span>
              <span>{{ cart()!.total | currency:'INR':'₹':'1.0-0' }}</span>
            </div>
            <div class="flex justify-between text-sm">
              <span class="text-muted">Shipping</span>
              <span class="text-success" style="font-weight:600;">Free</span>
            </div>
            <div class="flex justify-between text-sm">
              <span class="text-muted">GST (18%)</span>
              <span>{{ (cart()!.total*0.18) | currency:'INR':'₹':'1.2-2' }}</span>
            </div>
            <div class="divider"></div>
            <div class="flex justify-between" style="font-weight:800;font-size:1.05rem;">
              <span>Total</span>
              <span style="color:var(--c-brand);">{{ (cart()!.total*1.18) | currency:'INR':'₹':'1.0-0' }}</span>
            </div>
          </div>

          <div class="field mb-3">
            <label class="label">Delivery Address <span style="color:var(--c-error);">*</span></label>
            <textarea class="textarea" [(ngModel)]="address" rows="3" placeholder="Full address with city, state & PIN code" style="min-height:80px;"></textarea>
          </div>

          <div class="field mb-5">
            <label class="label">Order Notes <span class="label-hint">(optional)</span></label>
            <input class="input" [(ngModel)]="notes" placeholder="Special instructions…">
          </div>

          <button class="btn btn-primary btn-lg w-full justify-center" (click)="checkout()" [disabled]="!address.trim()||checkingOut()">
            @if (checkingOut()) { <div class="spinner white sm"></div> } @else { <span class="i sm">lock</span> }
            Proceed to Payment
          </button>

          <div class="flex items-center justify-center gap-2 mt-3 text-xs text-muted">
            <span class="i xs">security</span> 256-bit SSL · Secured by Razorpay
          </div>
        </div>

        <!-- Trust badges -->
        <div class="card p-4" style="border-radius:var(--r-lg);">
          @for (t of trustBadges; track t.label) {
            <div class="flex items-center gap-3" style="padding:8px 0;border-bottom:1px solid var(--c-ink-50);">
              <span class="i xs f text-success">{{ t.icon }}</span>
              <span class="text-sm text-muted">{{ t.label }}</span>
            </div>
          }
        </div>
      </div>
    </div>
  }
</div>
  `
})
export class CartComponent implements OnInit {
  private platform = inject(PlatformService);
  private auth     = inject(AuthService);
  private router   = inject(Router);
  private snack    = inject(MatSnackBar);

  readonly cart        = signal<Cart|null>(null);
  readonly checkingOut = signal(false);
  address = ''; notes = '';

  readonly trustBadges = [
    { icon:'verified',       label:'Genuine quality-tested parts' },
    { icon:'local_shipping', label:'Free shipping on all orders' },
    { icon:'replay',         label:'30-day return policy' },
    { icon:'support_agent',  label:'24/7 customer support' },
  ];

  ngOnInit(): void {
    this.platform.cart().subscribe(c => this.cart.set(c));
    const u = this.auth.user();
    if (u?.address) this.address = [u.address, u.city, u.state, u.pincode].filter(Boolean).join(', ');
  }

  updateQty(id: string, qty: number): void { this.platform.updateCartItem(id, qty).subscribe(c => this.cart.set(c)); }
  removeItem(id: string): void { this.platform.removeCartItem(id).subscribe(c => this.cart.set(c)); }
  clearCart(): void { this.platform.clearCart().subscribe(c => this.cart.set(c)); }

  checkout(): void {
    if (!this.address.trim()) return;
    this.checkingOut.set(true);
    this.platform.checkout(this.address, this.notes).subscribe({
      next: order => {
        this.platform.createOrderPayment(order.id).subscribe({
          next: (po: PaymentOrder) => {
            if (po.dummy) {
              this.platform.verifyPayment(po.localPaymentId, {
                razorpayOrderId: po.razorpayOrderId,
                razorpayPaymentId: 'dummy_pay_' + crypto.randomUUID(),
                razorpaySignature: 'dummy_signature'
              }).subscribe(() => {
                this.checkingOut.set(false);
                // Refresh local cart to show it's empty
                this.platform.cart().subscribe(c => this.cart.set(c));
                this.snack.open('Order placed with dummy payment', 'View Orders', { duration: 5000 });
                void this.router.navigateByUrl('/orders');
              });
            } else {
              const rzp = new Razorpay({
                key: po.keyId, amount: po.amountPaise, currency: po.currency,
                order_id: po.razorpayOrderId, name: 'Durwankur Mobile Training Center',
                description: 'Order Payment', theme: { color: '#2563eb' },
                handler: (res: any) => {
                  this.platform.verifyPayment(po.localPaymentId, {
                    razorpayOrderId: res.razorpay_order_id,
                    razorpayPaymentId: res.razorpay_payment_id,
                    razorpaySignature: res.razorpay_signature
                  }).subscribe(() => {
                    this.checkingOut.set(false);
                    // Refresh local cart to show it's empty
                    this.platform.cart().subscribe(c => this.cart.set(c));
                    this.snack.open('Payment successful', 'View Orders', { duration: 5000 });
                    void this.router.navigateByUrl('/orders');
                  });
                },
                modal: { ondismiss: () => this.checkingOut.set(false) }
              });
              rzp.open();
            }
          },
          error: e => { this.checkingOut.set(false); this.snack.open(e?.error?.message||'Payment failed', 'Close', { duration: 4000 }); }
        });
      },
      error: e => { this.checkingOut.set(false); this.snack.open(e?.error?.message||'Checkout failed', 'Close', { duration: 4000 }); }
    });
  }
}
