"use client";

import type { CatalogProduct } from "@/lib/products";
import { useHomeContent } from "@/components/home-content-context";
import { ProductGridCard } from "@/components/product-grid-card";
import {
  FadeInUp,
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/scroll-motion";

const RECENT_SLUGS = [
  "fluted-console",
  "rounded-edge-console",
  "signature-dining-table",
  "coffee-table",
  "dining-chair",
] as const;

const SECTION_HEADING =
  "mb-5 text-center font-condensed text-[1.35rem] font-semibold uppercase tracking-[0.12em] text-ink md:mb-6 md:text-[1.65rem] md:tracking-[0.14em]";

export function RecentlyViewedSection({ products }: { products: CatalogProduct[] }) {
  const { recently_viewed } = useHomeContent();
  const displayProducts = RECENT_SLUGS.map((slug) =>
    products.find((p) => p.slug === slug)
  ).filter(Boolean) as CatalogProduct[];

  return (
    <section className="bg-background px-5 py-10 md:px-10 md:py-12 lg:px-16">
      <FadeInUp>
        <h2 className={SECTION_HEADING}>{recently_viewed.title}</h2>

        <StaggerContainer
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5 lg:gap-5"
          stagger={0.06}
        >
          {displayProducts.map((product) => (
            <StaggerItem key={product.id} className="h-full">
              <ProductGridCard product={product} />
            </StaggerItem>
          ))}
        </StaggerContainer>
      </FadeInUp>
    </section>
  );
}
