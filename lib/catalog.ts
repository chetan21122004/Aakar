import fs from "fs"
import path from "path"
import { unstable_noStore as noStore } from "next/cache"
import { createStaticClient } from "@/lib/supabase/static"
import { createAdminClient } from "@/lib/supabase/admin"
import { formatStartingPrice } from "@/lib/format"
import { normalizeStoredImagePath } from "@/lib/media"
import { expandProductImages, type CatalogProduct, type ProductVariant } from "@/lib/products"
import { getProductDetails } from "@/lib/product-details"

type DbProduct = {
  id: string
  slug: string
  name: string
  short_description: string | null
  long_description: string | null
  materials: string[] | null
  dimensions_label: string | null
  specs: string[] | null
  production_time_label: string | null
  categories: { slug: string; name: string } | null
  product_images: { path: string; alt: string | null; sort_order: number }[]
  product_variants: {
    id: string
    sku: string
    options: { finish?: string }
    price_paise: number
    stock_qty: number
    is_default: boolean
    is_active: boolean
  }[]
}

const PRODUCT_SELECT = `
  id, slug, name, short_description, long_description, materials, dimensions_label, specs, production_time_label,
  categories ( slug, name ),
  product_images ( path, alt, sort_order ),
  product_variants ( id, sku, options, price_paise, stock_qty, is_default, is_active )
`

function mapProduct(row: DbProduct): CatalogProduct {
  const variants: ProductVariant[] = (row.product_variants ?? [])
    .filter((v) => v.is_active)
    .map((v) => ({
      id: v.id,
      sku: v.sku,
      options: v.options ?? {},
      pricePaise: v.price_paise,
      stockQty: v.stock_qty,
    }))

  const finishOptions = [
    ...new Set(
      variants.map((v) => v.options.finish).filter((f): f is string => Boolean(f))
    ),
  ]

  const storedImages = [...(row.product_images ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((img) => normalizeStoredImagePath(img.path))
  const images = expandProductImages(row.slug, storedImages)
  const cover = images[0] ?? "/placeholder.svg"
  const fallback = getProductDetails(row)
  const basePricePaise = variants.length
    ? Math.min(...variants.map((v) => v.pricePaise))
    : 0
  const finishes = finishOptions.length ? finishOptions : ["Natural Oil"]
  const resolvedVariants =
    variants.length > 0
      ? variants
      : [
          {
            id: `fallback:${row.id}`,
            sku: `AKR-${row.slug}`,
            options: { finish: finishes[0] },
            pricePaise: basePricePaise,
            stockQty: 0,
          },
        ]

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.categories?.name ?? "",
    categorySlug: row.categories?.slug ?? "",
    price: formatStartingPrice(basePricePaise),
    image: cover,
    description: row.short_description?.trim() || fallback?.description || "",
    longDescription: row.long_description?.trim() || fallback?.longDescription,
    materials: row.materials?.length ? row.materials : fallback?.materials,
    dimensions: row.dimensions_label?.trim() || fallback?.dimensions,
    specs: row.specs?.length ? row.specs : fallback?.specs,
    finishOptions: finishes,
    productionTime: row.production_time_label ?? undefined,
    basePricePaise,
    images: images.length ? images : [cover],
    options: { finish: finishes },
    variants: resolvedVariants,
  }
}

export async function getCatalogProducts(): Promise<CatalogProduct[]> {
  noStore()
  const supabase = createStaticClient()
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("is_published", true)
    .order("name")

  if (error || !data?.length) {
    return getCatalogProductsAdmin()
  }

  return (data as DbProduct[]).map(mapProduct)
}

async function getCatalogProductsAdmin(): Promise<CatalogProduct[]> {
  try {
    const admin = createAdminClient()
    const { data, error } = await admin
      .from("products")
      .select(PRODUCT_SELECT)
      .eq("is_published", true)
      .order("name")
    if (error || !data) return []
    return (data as DbProduct[]).map(mapProduct)
  } catch {
    return []
  }
}

export async function getProductBySlugFromDb(slug: string): Promise<CatalogProduct | null> {
  return (await getCatalogProducts()).find((product) => product.slug === slug) ?? null
}

export async function getProductSlugs(): Promise<string[]> {
  const products = await getCatalogProducts()
  return products.map((p) => p.slug)
}

export type DbCollection = {
  id: string
  slug: string
  name: string
  tagline: string | null
  eyebrow: string | null
  narrative: string | null
  image_path: string | null
  accent_image_path: string | null
  collection_products: { product_id: string; sort_order: number; products: { slug: string } | null }[]
}

export async function getCollectionsFromDb() {
  noStore()
  const supabase = createStaticClient()
  const { data, error } = await supabase
    .from("collections")
    .select(
      `id, slug, name, tagline, eyebrow, narrative, image_path, accent_image_path,
       collection_products ( product_id, sort_order, products ( slug ) )`
    )
    .eq("is_published", true)
    .order("sort_order")

  if (error || !data) return []
  return data as DbCollection[]
}

export async function getCollectionBySlugFromDb(slug: string) {
  const collections = await getCollectionsFromDb()
  return collections.find((c) => c.slug === slug) ?? null
}

export type CollectionMembership = {
  slug: string
  name: string
  productSlugs: string[]
}

export async function getPublishedCollectionMembership(): Promise<CollectionMembership[]> {
  const collections = await getCollectionsFromDb()
  return collections.map((collection) => ({
    slug: collection.slug,
    name: collection.name,
    productSlugs: [...(collection.collection_products ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((item) => item.products?.slug)
      .filter((slug): slug is string => Boolean(slug)),
  }))
}

const LOCAL_LOOKBOOKS: Record<string, { dir: string; name: string }> = {
  "hampi-rift": { dir: "Hampi Collection", name: "Hampi Rift" },
  "still-mandu": { dir: "Still Mandu Collection", name: "Still Mandu" },
}

export type LookbookImage = { src: string; alt: string }

function pageNumber(filename: string) {
  const match = filename.match(/page-(\d+)/i)
  return match ? Number(match[1]) : 0
}

export function getLocalLookbook(slug: string): LookbookImage[] {
  const folder = LOCAL_LOOKBOOKS[slug]
  if (!folder) return []
  const directory = path.join(process.cwd(), "public", "collections", folder.dir)
  if (!fs.existsSync(directory)) return []
  return fs
    .readdirSync(directory)
    .filter((file) => file.toLowerCase().endsWith(".webp"))
    .sort((a, b) => pageNumber(a) - pageNumber(b))
    .map((file) => ({
      src: `/collections/${encodeURIComponent(folder.dir)}/${encodeURIComponent(file)}`,
      alt: `${folder.name} lookbook, page ${pageNumber(file)}`,
    }))
}

export async function getCollectionLookbook(slug: string): Promise<LookbookImage[]> {
  try {
    const supabase = createStaticClient()
    const { data: collection, error: collectionError } = await supabase
      .from("collections")
      .select("id")
      .eq("slug", slug)
      .maybeSingle()
    if (collectionError || !collection) return getLocalLookbook(slug)

    const { data, error } = await supabase
      .from("collection_images")
      .select("path, alt, sort_order")
      .eq("collection_id", collection.id)
      .order("sort_order")

    if (error || !data?.length) return getLocalLookbook(slug)
    return data.map((image) => ({
      src: image.path,
      alt: image.alt ?? "Collection lookbook",
    }))
  } catch {
    return getLocalLookbook(slug)
  }
}

export async function getCategoriesFromDb() {
  const supabase = createStaticClient()
  const { data } = await supabase
    .from("categories")
    .select("slug, name, description, image_path, sort_order")
    .eq("is_published", true)
    .order("sort_order")
  return data ?? []
}

export async function getFaqsFromDb() {
  const supabase = createStaticClient()
  const { data } = await supabase
    .from("faqs")
    .select("question, answer, sort_order")
    .eq("is_published", true)
    .order("sort_order")
  return data ?? []
}

export async function getBlogPostsFromDb() {
  const supabase = createStaticClient()
  const { data } = await supabase
    .from("blog_posts")
    .select("slug, title, category, excerpt, image_path, published_at")
    .eq("is_published", true)
    .order("published_at", { ascending: false })
  return data ?? []
}

export async function getBlogPostBySlugFromDb(slug: string) {
  const supabase = createStaticClient()
  const { data } = await supabase
    .from("blog_posts")
    .select(`slug, title, category, excerpt, image_path, published_at, blog_post_sections ( heading, body, sort_order )`)
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle()
  return data
}
