import { cn } from "@/lib/utils"

const STEPS = [
  { id: "account", label: "Account" },
  { id: "delivery", label: "Delivery" },
  { id: "review", label: "Review" },
  { id: "payment", label: "Payment" },
] as const

export type CheckoutStepId = (typeof STEPS)[number]["id"]

export function CheckoutStepper({ current }: { current: CheckoutStepId }) {
  const currentIndex = STEPS.findIndex((step) => step.id === current)

  return (
    <nav aria-label="Checkout progress" className="mb-10 border-b border-border pb-6">
      <ol className="flex flex-wrap items-center gap-2 sm:gap-0">
        {STEPS.map((step, index) => {
          const done = index < currentIndex
          const active = index === currentIndex
          return (
            <li key={step.id} className="flex items-center font-sans text-xs sm:text-sm">
              {index > 0 ? (
                <span className="mx-2 hidden text-muted-foreground sm:inline" aria-hidden>
                  ›
                </span>
              ) : null}
              <span
                className={cn(
                  "flex items-center gap-2 rounded-full px-2 py-1 sm:px-3",
                  active && "bg-primary/10 font-semibold text-primary",
                  done && "text-foreground",
                  !active && !done && "text-muted-foreground"
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold tabular-nums",
                    active && "border-primary bg-primary text-primary-foreground",
                    done && "border-primary bg-primary text-primary-foreground",
                    !active && !done && "border-border bg-background text-muted-foreground"
                  )}
                >
                  {index + 1}
                </span>
                <span className="hidden sm:inline">{step.label}</span>
                <span className="sm:hidden">{step.label}</span>
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}