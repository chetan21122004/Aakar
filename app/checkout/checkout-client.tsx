"use client"

import { useEffect, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Header } from "@/components/header"
import { FooterSection } from "@/components/sections/footer-section"
import { CheckoutOrderSummary } from "@/components/checkout/order-summary"
import { CheckoutStepper, type CheckoutStepId } from "@/components/checkout/checkout-stepper"
import { useCart } from "@/contexts/cart-context"
import {
  FREE_SHIPPING_THRESHOLD_PAISE,
  SHIPPING_PAISE,
} from "@/lib/constants"
import { formatINR } from "@/lib/format"
import { getOrCreateGuestToken } from "@/lib/guest-token"
import { readLocalSession } from "@/lib/local-auth"
import { loadRazorpayScript, openRazorpayCheckout } from "@/lib/razorpay-client"

const checkoutSchema = z.object({
  name: z.string().min(2, "Name is required"),
  phone: z.string().min(10, "Valid phone required"),
  email: z.string().email("Valid email required"),
  address: z.string().min(5, "Address is required"),
  city: z.string().min(2, "City is required"),
  state: z.string().min(2, "State is required"),
  pincode: z.string().min(6, "Valid pincode required"),
})

type CheckoutForm = z.infer<typeof checkoutSchema>

const inputClass =
  "w-full border border-border bg-input px-4 py-3 font-sans text-sm focus:outline-none focus:ring-1 focus:ring-primary"

export default function CheckoutPage() {
  const router = useRouter()
  const { items, subtotalPaise, clearCart, isReady, syncToServer } = useCart()
  const [step, setStep] = useState<CheckoutStepId>("account")
  const [sessionEmail, setSessionEmail] = useState<string | null>(null)
  const [paying, setPaying] = useState(false)
  const [paid, setPaid] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const shippingPaise =
    subtotalPaise >= FREE_SHIPPING_THRESHOLD_PAISE ? 0 : items.length > 0 ? SHIPPING_PAISE : 0
  const totalPaise = subtotalPaise + shippingPaise

  const form = useForm<CheckoutForm>({ resolver: zodResolver(checkoutSchema) })
  const { register, getValues, watch, trigger, formState: { errors } } = form
  const values = watch()

  useEffect(() => {
    const session = readLocalSession()
    if (session) {
      setSessionEmail(session.email)
      form.reset({
        name: session.name ?? "",
        email: session.email,
        phone: session.phone ?? "",
        address: "",
        city: "",
        state: "",
        pincode: "",
      })
    }
  }, [form])

  useEffect(() => {
    if (isReady && items.length === 0 && !paid && !paying) {
      router.replace("/cart")
    }
  }, [isReady, items.length, paid, paying, router])

  const goDelivery = async () => {
    setError(null)
    setStep("delivery")
  }

  const goReview = async () => {
    setError(null)
    const ok = await trigger(["name", "phone", "email", "address", "city", "state", "pincode"])
    if (ok) setStep("review")
  }

  const goPayment = () => {
    setError(null)
    setStep("payment")
  }

  const placeOrderAndPay = async () => {
    const data = getValues()
    const parsed = checkoutSchema.safeParse(data)
    if (!parsed.success) {
      setStep("delivery")
      await trigger()
      return
    }

    if (items.some((item) => item.variantId.startsWith("demo:"))) {
      setError("This cart includes products with demo prices. Please request a quote before payment.")
      return
    }
    setPaying(true)
    setError(null)
    try {
      await syncToServer()
      const guestToken = getOrCreateGuestToken()
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...parsed.data, guestToken }),
      })
      const result = await res.json()
      if (!res.ok) {
        setError(typeof result.error === "string" ? result.error : "Checkout failed")
        setPaying(false)
        return
      }

      await loadRazorpayScript()
      const checkout = openRazorpayCheckout({
        key: result.razorpayKeyId,
        amount: result.totalPaise,
        currency: "INR",
        name: "Aakar Woodcraft",
        description: `Order ${result.orderNumber}`,
        order_id: result.razorpayOrderId,
        prefill: {
          name: parsed.data.name,
          email: parsed.data.email,
          contact: parsed.data.phone,
        },
        notes: { orderId: result.orderId },
        theme: { color: "#5c3d2e" },
        handler: async (response) => {
          try {
            const verifyRes = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: result.orderId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                guestToken,
              }),
            })
            const verifyResult = await verifyRes.json()
            if (!verifyRes.ok) {
              setError(typeof verifyResult.error === "string" ? verifyResult.error : "Payment verification failed")
              setPaying(false)
              return
            }
            setPaid(true)
            clearCart()
            router.push(`/order-confirmation?orderId=${result.orderId}`)
          } catch {
            setError("Payment succeeded but could not be verified. Please contact us with your order number.")
            setPaying(false)
          }
        },
        modal: {
          ondismiss: () => {
            setPaying(false)
            setError("Payment was cancelled. Your order is saved as unpaid — you can try again from this step.")
          },
        },
      })

      checkout.on("payment.failed", (response) => {
        setPaying(false)
        setError(response.error.description ?? "Payment failed. Please try another method.")
      })

      checkout.open()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.")
      setPaying(false)
    }
  }

  if (!isReady || items.length === 0) {
    return (
      <main className="min-h-screen bg-background">
        <Header />
        <div className="pt-32 pb-20 text-center type-body">Loading...</div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-background">
      <Header />

      <section className="px-6 pb-20 pt-32 md:px-12 lg:px-20">
        <div className="mx-auto max-w-6xl">
          <h1 className="type-h1 mb-2">Checkout</h1>
          <p className="type-body mb-8 text-muted-foreground">
            Complete each step — payment is only on the final screen.
          </p>

          <CheckoutStepper current={step} />

          {error ? (
            <div className="mb-6 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>
          ) : null}

          <div className="grid gap-12 lg:grid-cols-2">
            <div className="min-w-0">
              {step === "account" ? (
                <div className="space-y-6 border border-border bg-card p-6">
                  <h2 className="type-h3 text-lg">1. Account</h2>
                  {sessionEmail ? (
                    <div className="rounded border border-border bg-muted/30 p-4 font-sans text-sm">
                      <p className="font-medium text-foreground">Signed in</p>
                      <p className="mt-1 text-muted-foreground">{sessionEmail}</p>
                      <Link href="/account" className="mt-3 inline-block text-sm text-primary hover:underline">
                        Manage account
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-4 font-sans text-sm">
                      <p className="text-muted-foreground">
                        Sign in for faster checkout and order history, or continue as a guest.
                      </p>
                      <div className="flex flex-wrap gap-3">
                        <Link href="/login?redirect=/checkout" className="btn-primary px-6">
                          Sign in
                        </Link>
                        <Link href="/signup?redirect=/checkout" className="btn-secondary px-6">
                          Create account
                        </Link>
                      </div>
                    </div>
                  )}
                  <button type="button" className="btn-primary w-full sm:w-auto" onClick={goDelivery}>
                    {sessionEmail ? "Continue to delivery" : "Continue as guest"}
                  </button>
                </div>
              ) : null}

              {step === "delivery" ? (
                <div className="space-y-6 border border-border bg-card p-6">
                  <h2 className="type-h3 text-lg">2. Delivery address</h2>
                  <div className="space-y-5">
                    <div>
                      <label className="type-label mb-2 block">Full name</label>
                      <input {...register("name")} className={inputClass} autoComplete="name" />
                      {errors.name ? <p className="mt-1 text-sm text-red-600">{errors.name.message}</p> : null}
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <label className="type-label mb-2 block">Phone</label>
                        <input {...register("phone")} className={inputClass} autoComplete="tel" />
                        {errors.phone ? <p className="mt-1 text-sm text-red-600">{errors.phone.message}</p> : null}
                      </div>
                      <div>
                        <label className="type-label mb-2 block">Email</label>
                        <input {...register("email")} type="email" className={inputClass} autoComplete="email" />
                        {errors.email ? <p className="mt-1 text-sm text-red-600">{errors.email.message}</p> : null}
                      </div>
                    </div>
                    <div>
                      <label className="type-label mb-2 block">Street address</label>
                      <input {...register("address")} className={inputClass} autoComplete="street-address" />
                      {errors.address ? <p className="mt-1 text-sm text-red-600">{errors.address.message}</p> : null}
                    </div>
                    <div className="grid gap-5 sm:grid-cols-3">
                      <div>
                        <label className="type-label mb-2 block">City</label>
                        <input {...register("city")} className={inputClass} autoComplete="address-level2" />
                        {errors.city ? <p className="mt-1 text-sm text-red-600">{errors.city.message}</p> : null}
                      </div>
                      <div>
                        <label className="type-label mb-2 block">State</label>
                        <input {...register("state")} className={inputClass} autoComplete="address-level1" />
                        {errors.state ? <p className="mt-1 text-sm text-red-600">{errors.state.message}</p> : null}
                      </div>
                      <div>
                        <label className="type-label mb-2 block">Pincode</label>
                        <input {...register("pincode")} className={inputClass} autoComplete="postal-code" />
                        {errors.pincode ? <p className="mt-1 text-sm text-red-600">{errors.pincode.message}</p> : null}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button type="button" className="btn-secondary" onClick={() => setStep("account")}>
                      Back
                    </button>
                    <button type="button" className="btn-primary" onClick={goReview}>
                      Continue to review
                    </button>
                  </div>
                </div>
              ) : null}

              {step === "review" ? (
                <div className="space-y-6 border border-border bg-card p-6">
                  <h2 className="type-h3 text-lg">3. Review your order</h2>
                  <ReviewBlock title="Delivering to" onEdit={() => setStep("delivery")}>
                    <p className="font-medium">{values.name}</p>
                    <p>{values.address}</p>
                    <p>
                      {values.city}, {values.state} {values.pincode}
                    </p>
                    <p className="text-muted-foreground">
                      {values.phone} · {values.email}
                    </p>
                  </ReviewBlock>
                  <p className="font-sans text-sm text-muted-foreground">
                    By placing your order, you agree to our terms and understand that custom pieces may have longer lead
                    times.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <button type="button" className="btn-secondary" onClick={() => setStep("delivery")}>
                      Back
                    </button>
                    <button type="button" className="btn-primary" onClick={goPayment}>
                      Continue to payment
                    </button>
                  </div>
                </div>
              ) : null}

              {step === "payment" ? (
                <div className="space-y-6 border border-border bg-card p-6">
                  <h2 className="type-h3 text-lg">4. Payment</h2>
                  <ReviewBlock title="Delivery" onEdit={() => setStep("delivery")}>
                    <p className="text-sm">
                      {values.name} — {values.city}, {values.pincode}
                    </p>
                  </ReviewBlock>
                  <div className="rounded border border-border bg-muted/20 p-4 font-sans text-sm">
                    <p className="font-medium">Pay securely online</p>
                    <p className="mt-1 text-muted-foreground">
                      UPI, cards, net banking, and wallets via our payment partner. You will confirm the amount on the
                      next screen.
                    </p>
                  </div>
                  <button type="button" className="btn-primary w-full" disabled={paying} onClick={placeOrderAndPay}>
                    {paying ? "Opening secure payment…" : `Place order · ${formatINR(totalPaise)}`}
                  </button>
                  <p className="text-center font-sans text-xs text-muted-foreground">
                    Test mode: no real charge when using test keys.
                  </p>
                  <button type="button" className="btn-secondary w-full" disabled={paying} onClick={() => setStep("review")}>
                    Back to review
                  </button>
                </div>
              ) : null}
            </div>

            <CheckoutOrderSummary
              items={items}
              subtotalPaise={subtotalPaise}
              shippingPaise={shippingPaise}
              totalPaise={totalPaise}
            />
          </div>
        </div>
      </section>

      <FooterSection />
    </main>
  )
}

function ReviewBlock({
  title,
  onEdit,
  children,
}: {
  title: string
  onEdit: () => void
  children: ReactNode
}) {
  return (
    <div className="rounded border border-border p-4 font-sans text-sm">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="font-medium text-foreground">{title}</span>
        <button type="button" className="text-sm text-primary hover:underline" onClick={onEdit}>
          Change
        </button>
      </div>
      <div className="space-y-0.5 text-muted-foreground">{children}</div>
    </div>
  )
}