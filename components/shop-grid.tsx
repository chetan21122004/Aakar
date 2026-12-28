"use client"

import { Search, X } from "lucide-react"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { ProductCard } from "@/components/product-card"
import type { CatalogProduct } from "@/lib/products"

export type ShopCollection = {
  slug: string
  name: string
  productSlugs: string[]
}

type ShopFilter =
  | { type: "all"; slug: "all"; label: "All" }
  | { type: "collection"; slug: string; label: string }
  | { type: "category"; slug: string; label: string }

function buildCategoryFilters(products: CatalogProduct[]): ShopFilter[] {
  const filters: ShopFilter[] = [{ type: "all", slug: "all", label: "All" }]
  const categories = new Map<string, string>()
  for (const product of products) {
    if (!product.categorySlug) continue
    categories.set(product.categorySlug, product.category || product.categorySlug)
  }
  const categoryFilters = [...categories.entries()]
    .sort((a, b) => a[1].localeCompare(b[1]))
    .map(([slug, label]) => ({ type: "category" as const, slug, label }))
  filters.push(...categoryFilters)
  return filters
}

function buildCollectionFilters(products: CatalogProduct[], collections?: ShopCollection[]): ShopFilter[] {
  const filters: ShopFilter[] = []
  for (const collection of collections ?? []) {
    const count = products.filter((product) => collection.productSlugs.includes(product.slug)).length
    if (count > 0) {
      filters.push({ type: "collection", slug: collection.slug, label: collection.name })
    }
  }
  return filters
}

function allShopFilters(categoryFilters: ShopFilter[], collectionFilters: ShopFilter[]) {
  return [...categoryFilters, ...collectionFilters]
}

function resolveInitialFilter(
  filters: ShopFilter[],
  initialCollection?: string,
  initialCategory?: string
): string {
  if (initialCategory) {
    const match = filters.find((filter) => filter.type === "category" && filter.slug === initialCategory)
    if (match) return `category:${match.slug}`
  }
  if (initialCollection && initialCollection !== "all") {
    const match = filters.find((filter) => filter.type === "collection" && filter.slug === initialCollection)
    if (match) return `collection:${match.slug}`
  }
  return "all"
}

function filterProducts(products: CatalogProduct[], activeKey: string, collections?: ShopCollection[]) {
  if (activeKey === "all") return products

  if (activeKey.startsWith("collection:")) {
    const slug = activeKey.slice("collection:".length)
    const collection = collections?.find((item) => item.slug === slug)
    if (!collection) return products
    return products.filter((product) => collection.productSlugs.includes(product.slug))
  }

  if (activeKey.startsWith("category:")) {
    const slug = activeKey.slice("category:".length)
    return products.filter((product) => product.categorySlug === slug)
  }

  return products
}

function productSearchText(product: CatalogProduct): string {
  const parts = [
    product.name,
    product.slug.replace(/-/g, " "),
    product.category,
    product.description,
    product.longDescription,
    ...(product.materials ?? []),
    ...(product.specs ?? []),
  ]
  return parts.filter(Boolean).join(" ").toLowerCase()
}

function matchesSearch(product: CatalogProduct, rawQuery: string): boolean {
  const query = rawQuery.trim().toLowerCase()
  if (!query) return true
  const blob = productSearchText(product)
  return query.split(/\s+/).every((token) => blob.includes(token))
}

function shopUrlQuery(activeKey: string, search: string): string {
  const params = new URLSearchParams()
  if (activeKey.startsWith("collection:")) {
    params.set("collection", activeKey.slice("collection:".length))
  } else if (activeKey.startsWith("category:")) {
    params.set("category", activeKey.slice("category:".length))
  }
  const q = search.trim()
  if (q) params.set("q", q)
  const serialized = params.toString()
  return serialized ? `?${serialized}` : ""
}

type ShopGridProps = {
  products: CatalogProduct[]
  collections?: ShopCollection[]
  initialCollection?: string
  initialCategory?: string
  initialQuery?: string
}

export function ShopGrid({
  products,
  collections,
  initialCollection,
  initialCategory,
  initialQuery = "",
}: ShopGridProps) {
  const router = useRouter()
  const pathname = usePathname()
  const categoryFilters = useMemo(() => buildCategoryFilters(products), [products])
  const collectionFilters = useMemo(() => buildCollectionFilters(products, collections), [products, collections])
  const filters = useMemo(
    () => allShopFilters(categoryFilters, collectionFilters),
    [categoryFilters, collectionFilters]
  )
  const startingKey = resolveInitialFilter(filters, initialCollection, initialCategory)
  const [activeKey, setActiveKey] = useState(startingKey)
  const [search, setSearch] = useState(initialQuery ?? "")

  const categoryFiltered = useMemo(
    () => filterProducts(products, activeKey, collections),
    [activeKey, products, collections]
  )

  const filteredProducts = useMemo(
    () => categoryFiltered.filter((product) => matchesSearch(product, search)),
    [categoryFiltered, search]
  )

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const next = `${pathname}${shopUrlQuery(activeKey, search)}`
      const current = `${pathname}${window.location.search}`
      if (next !== current) router.replace(next, { scroll: false })
    }, 300)
    return () => window.clearTimeout(timeout)
  }, [activeKey, search, pathname, router])

  const hasActiveSearch = search.trim().length > 0

  return (
    <div>
      <div className="sticky top-[4.75rem] z-20 -mx-4 mb-4 border-y border-[#E7E0D8] bg-[#F6EFE5]/95 px-4 py-3 backdrop-blur-xl md:static md:z-0 md:mx-0 md:mb-6 md:border-x-0 md:border-t-0 md:bg-transparent md:px-0 md:py-0 md:pb-4 md:backdrop-blur-none">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-sans text-xs text-[#5C524A] md:text-sm">
              {filteredProducts.length} of {products.length} {products.length === 1 ? "piece" : "pieces"}
              {hasActiveSearch && categoryFiltered.length !== filteredProducts.length
                ? ` matching “${search.trim()}”`
                : null}
            </p>
            <label className="relative w-full sm:max-w-xs md:max-w-sm">
              <span className="sr-only">Search furniture</span>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8A7E74]"
                aria-hidden
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, material, category…"
                autoComplete="off"
                className="w-full rounded-full border border-[#E7E0D8] bg-white py-2.5 pl-9 pr-9 font-sans text-[13px] text-[#1F1A17] placeholder:text-[#8A7E74] outline-none ring-[#302A26]/20 transition-shadow focus:border-[#C9BFB4] focus:ring-2"
              />
              {hasActiveSearch ? (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#5C524A] hover:bg-[#F3EDE4]"
                  aria-label="Clear search"
                >
                  <X className="size-3.5" />
                </button>
              ) : null}
            </label>
          </div>

          <div className="flex flex-col gap-2.5">
            {categoryFilters.length > 1 ? (
              <div className="flex flex-col gap-1.5">
                <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8A7E74]">
                  Category
                </p>
                <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
                  {categoryFilters.map((filter) => {
                    const key = filter.type === "all" ? "all" : `${filter.type}:${filter.slug}`
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setActiveKey(key)}
                        className={`shrink-0 cursor-pointer rounded-full px-3.5 py-2 font-sans !text-[13px] font-medium !normal-case !tracking-normal transition-colors duration-200 touch-manipulation ${
                          activeKey === key
                            ? "bg-[#302A26] text-white"
                            : "bg-[#F3EDE4] text-[#5C524A] hover:bg-[#E7E0D8] hover:text-[#1F1A17]"
                        }`}
                      >
                        {filter.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : null}
            {collectionFilters.length > 0 ? (
              <div className="flex flex-col gap-1.5">
                <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8A7E74]">
                  Collection
                </p>
                <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
                  {collectionFilters.map((filter) => {
                    const key = `${filter.type}:${filter.slug}`
                    const selected = activeKey === key
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setActiveKey(selected ? "all" : key)}
                        className={`shrink-0 cursor-pointer rounded-full px-3.5 py-2 font-sans !text-[13px] font-medium !normal-case !tracking-normal transition-colors duration-200 touch-manipulation ${
                          selected
                            ? "bg-[#6B5344] text-white"
                            : "border border-[#E0D5C8] bg-white text-[#5C524A] hover:border-[#C9BFB4] hover:text-[#1F1A17]"
                        }`}
                      >
                        {filter.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {filteredProducts.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      {filteredProducts.length === 0 && products.length > 0 && (
        <p className="py-20 text-center font-sans text-[#6B5E54]">
          {hasActiveSearch ? (
            <>
              No pieces match <strong>{search.trim()}</strong>
              {activeKey !== "all" ? " in this filter" : ""}. Try another term or choose <strong>All</strong>.
            </>
          ) : (
            <>
              No products in this filter yet. Choose <strong>All</strong> to see the full shop.
            </>
          )}
        </p>
      )}

      {products.length === 0 && (
        <p className="py-20 text-center font-sans text-[#6B5E54]">No published products yet.</p>
      )}
    </div>
  )
}