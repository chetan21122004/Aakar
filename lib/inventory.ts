export type FulfillmentType = "made_to_order" | "in_stock" | "hybrid"

/** Whether checkout/cart can include `qty` of a variant given stock rules. */
export function allowsPurchaseQty(
  fulfillment: FulfillmentType,
  stockQty: number,
  qty: number
): boolean {
  if (qty <= 0) return false
  if (fulfillment === "made_to_order") return true
  if (fulfillment === "in_stock") return stockQty >= qty
  if (stockQty <= 0) return true
  return stockQty >= qty
}

export function stockLimitMessage(
  fulfillment: FulfillmentType,
  stockQty: number,
  productName: string
): string {
  if (fulfillment === "made_to_order" || (fulfillment === "hybrid" && stockQty <= 0)) {
    return `${productName} is made to order — no stock cap applies.`
  }
  if (stockQty <= 0) return `${productName} is out of stock.`
  return `Only ${stockQty} available for ${productName}.`
}