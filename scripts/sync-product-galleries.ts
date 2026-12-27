/**
 * Replace product_images in Supabase with approved multi-image galleries.
 *
 * Usage: npx tsx --env-file=.env.local scripts/sync-product-galleries.ts
 */
import { createClient } from "@supabase/supabase-js"
import { approvedProductGalleries } from "../lib/pdf-catalog"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()

if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY")
  process.exit(1)
}

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
})

async function main() {
  const slugs = Object.keys(approvedProductGalleries)
  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("id, slug, name")
    .in("slug", slugs)
  if (productsError) throw new Error(productsError.message)

  const bySlug = new Map(products?.map((p) => [p.slug, p]) ?? [])
  let updated = 0

  for (const slug of slugs) {
    const product = bySlug.get(slug)
    if (!product) {
      console.warn(`skip missing product: ${slug}`)
      continue
    }
    const paths = [...new Set(approvedProductGalleries[slug].filter(Boolean))]
    if (!paths.length) continue

    const { error: deleteError } = await supabase.from("product_images").delete().eq("product_id", product.id)
    if (deleteError) throw new Error(deleteError.message)

    const rows = paths.map((path, sort_order) => ({
      product_id: product.id,
      path,
      alt: product.name,
      sort_order,
    }))
    const { error: insertError } = await supabase.from("product_images").insert(rows)
    if (insertError) throw new Error(insertError.message)

    console.log(`${slug}: ${rows.length} images`)
    updated += 1
  }

  console.log(`Done. Updated ${updated} products.`)
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})