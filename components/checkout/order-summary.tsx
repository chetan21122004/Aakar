import Image from "next/image"
import Link from "next/link"
import type { CartItem } from "@/contexts/cart-context"
import { formatINR, formatOptionsLabel } from "@/lib/format"

type OrderSummaryProps = {
  items: CartItem[]
  subtotalPaise: number
  shippingPaise: number
  totalPaise: number
  showBackToCart?: boolean
}

export function CheckoutOrderSummary({
  items,
  subtotalPaise,
  shippingPaise,
  totalPaise,
  showBackToCart = true,
}: OrderSummaryProps) {
  return (
    <div className="border border-border bg-card p-6 lg:sticky lg:top-28">
      <h2 className="type-h3 mb-6 text-lg">Order summary</h2>
      <ul className="mb-6 max-h-72 space-y-4 overflow-y-auto">
        {items.map((item) => (
          <li key={item.variantId} className="flex gap-3">
            <div className="relative h-14 w-14 shrink-0 overflow-hidden bg-muted">
              <Image src={item.image} alt={item.name} fill className="object-cover" sizes="56px" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-sans text-sm font-medium line-clamp-2">{item.name}</p>
              <p className="font-sans text-xs text-muted-foreground">
                {formatOptionsLabel(item.options)} × {item.qty}
              </p>
            </div>
            <p className="type-price-sm shrink-0">{formatINR(item.pricePaise * item.qty)}</p>
          </li>
        ))}
      </ul>
      <div className="space-y-2 border-t border-border pt-4 font-sans text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Subtotal</span>
          <span>{formatINR(subtotalPaise)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Shipping</span>
          <span>{shippingPaise === 0 ? "Free" : formatINR(shippingPaise)}</span>
        </div>
        <div className="flex justify-between border-t border-border pt-2 font-medium">
          <span>Order total</span>
          <span>{formatINR(totalPaise)}</span>
        </div>
      </div>
      {showBackToCart ? (
        <Link
          href="/cart"
          className="mt-6 block text-center font-sans text-sm text-muted-foreground hover:text-foreground"
        >
          ← Back to cart
        </Link>
      ) : null}
    </div>
  )
}