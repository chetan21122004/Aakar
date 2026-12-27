const PRODUCT_BUCKET = "product-media"

/** Decode DB paths that were saved with URL encoding (e.g. %20). */
export function normalizeStoredImagePath(path: string): string {
  if (!path) return path
  try {
    return decodeURIComponent(path)
  } catch {
    return path
  }
}

export function resolveProductImageSrc(path: string | null | undefined): string {
  if (!path) return "/placeholder.svg"
  const normalized = normalizeStoredImagePath(path)
  if (normalized.startsWith("http://") || normalized.startsWith("https://")) return normalized
  if (normalized.startsWith("/")) return normalized
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  return base
    ? `${base}/storage/v1/object/public/${PRODUCT_BUCKET}/${normalized}`
    : `/${normalized}`
}