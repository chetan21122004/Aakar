import { Header } from "@/components/header"
import { HeroSection } from "@/components/sections/hero-section"
import { ShopByCategorySection } from "@/components/sections/shop-by-category-section"
import { CraftDetailsSection } from "@/components/sections/craft-details-section"
import { BrandPhilosophySection } from "@/components/sections/brand-philosophy-section"
import { CraftMaterialsShowcaseSection } from "@/components/sections/craft-materials-showcase-section"
import { ModularHomesSection } from "@/components/sections/modular-homes-section"
import { JournalVoicesSection } from "@/components/sections/journal-voices-section"
import { RecentlyViewedSection } from "@/components/sections/recently-viewed-section"
import { EnquiryCurveSection } from "@/components/sections/enquiry-curve-section"
import { FooterSection } from "@/components/sections/footer-section"
import { HomeContentProvider } from "@/components/home-content-context"
import { getCatalogProducts } from "@/lib/catalog"
import { getHomeContent } from "@/lib/home-content"
import { notFound } from "next/navigation"

type PreviewHomeProps = {
  searchParams: Promise<{ t?: string }>
}

export default async function PreviewHome({ searchParams }: PreviewHomeProps) {
  const { t } = await searchParams
  if (!t) notFound()

  const [products, content] = await Promise.all([
    getCatalogProducts(),
    getHomeContent({ draft: true, previewToken: t }),
  ])

  return (
    <HomeContentProvider content={content}>
      <main className="min-h-screen bg-background">
        <div className="sticky top-0 z-[100] border-b border-amber-200/80 bg-amber-50 px-4 py-2 text-center font-sans text-xs font-semibold text-amber-950">
          Draft preview — not visible to shoppers until you publish from admin.
        </div>
        <Header />
        <HeroSection />
        <ShopByCategorySection products={products} />
        <CraftDetailsSection products={products} />
        <BrandPhilosophySection />
        <CraftMaterialsShowcaseSection />
        <ModularHomesSection />
        <JournalVoicesSection />
        <RecentlyViewedSection products={products} />
        <EnquiryCurveSection />
        <FooterSection />
      </main>
    </HomeContentProvider>
  )
}