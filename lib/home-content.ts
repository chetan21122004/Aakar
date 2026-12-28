import { unstable_noStore as noStore } from "next/cache"
import { createAdminClient } from "@/lib/supabase/admin"

export type HomeContent = {
  hero: {
    title: string
    subtitle: string
    poster_src: string
    video_src: string
    poster_alt: string
  }
  shop: {
    category_heading: string
    new_arrivals_heading: string
  }
  craft_details: {
    title: string
    journey_premium_src: string
    journey_modular_src: string
    gallery_arch_src: string
    gallery_water_src: string
    material_stone_src: string
    material_wood_src: string
    material_linen_src: string
    material_metal_src: string
  }
  brand_philosophy: {
    title: string
    body: string
  }
  craft_showcase: {
    cta_title: string
    cta_body: string
    cta_label: string
    tile_plank_src: string
    tile_fluted_src: string
    tile_leg_src: string
    tile_featured_src: string
  }
  modular_homes: {
    title: string
    partner_blueprints_src: string
    partner_meeting_src: string
    partner_floorplans_src: string
    visualize_src: string
  }
  journal: {
    stories_title: string
    testimonials_title: string
    story_1_title: string
    story_1_src: string
    story_2_title: string
    story_2_src: string
    story_3_title: string
    story_3_src: string
    voice_1_src: string
    voice_2_src: string
    voice_3_src: string
  }
  recently_viewed: {
    title: string
  }
  enquiry: {
    furniture_title: string
    furniture_body: string
    furniture_cta: string
    consultation_title: string
    consultation_body: string
    consultation_cta: string
    background_src: string
  }
  footer: {
    eyebrow: string
    title: string
    tagline: string
  }
}

export const defaultHomeContent: HomeContent = {
  hero: {
    title: "Objects. Spaces. Stories.",
    subtitle: "Contemporary Form. Rooted in Craft.",
    poster_src: "/images/hero/hero-objects-spaces.png",
    video_src: "/images/hero/hero_bg.mp4",
    poster_alt: "Stone arched courtyard with a circular craft table at center",
  },
  shop: {
    category_heading: "Shop by Furniture Category",
    new_arrivals_heading: "New Arrivals",
  },
  craft_details: {
    title: "Echoes of Mandu",
    journey_premium_src: "/catalog/still-mandu-dining-table.webp",
    journey_modular_src:
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1600&auto=format&fit=crop",
    gallery_arch_src: "/images/featured/arch-palace.jpg",
    gallery_water_src: "/images/featured/palace-water.jpg",
    material_stone_src: "/images/featured/material-stone.jpg",
    material_wood_src: "/images/featured/material-wood.jpg",
    material_linen_src: "/images/featured/material-linen.jpg",
    material_metal_src: "/images/featured/material-metal.jpg",
  },
  brand_philosophy: {
    title: "Brand Philosophy",
    body:
      "From solid wood frames to natural finishes and fine detailing, every Aakar Woodcraft piece is made with a focus on durability, comfort, and timeless design.",
  },
  craft_showcase: {
    cta_title: "Your Vision, Our Craft: Bespoke Commissions.",
    cta_body: "Custom-designed creations made to mark your space - form, finish, and fit.",
    cta_label: "Consult With Us",
    tile_plank_src: "/images/craft/woodstack.jpg",
    tile_fluted_src: "/images/craft/detail.jpg",
    tile_leg_src: "/images/craft/chair.jpg",
    tile_featured_src: "/images/craft/featured.jpg",
  },
  modular_homes: {
    title: "How Modular Homes Work",
    partner_blueprints_src: "/images/trade/blueprints.jpg",
    partner_meeting_src: "/images/trade/meeting.jpg",
    partner_floorplans_src: "/images/trade/floorplans.jpg",
    visualize_src: "/images/see-in-your-space/visualize-in-space.png",
  },
  journal: {
    stories_title: "Journal / Stories",
    testimonials_title: "Testimonials",
    story_1_title: "The Art of Teak",
    story_1_src: "/images/craft/detail.jpg",
    story_2_title: "Designing for Wellness",
    story_2_src: "/images/craft/featured.jpg",
    story_3_title: "Studio Visits: Our Artisans",
    story_3_src: "/images/craft/process.jpg",
    voice_1_src:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=200&auto=format&fit=crop",
    voice_2_src:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop",
    voice_3_src:
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?q=80&w=200&auto=format&fit=crop",
  },
  recently_viewed: {
    title: "Recently Viewed Products",
  },
  enquiry: {
    furniture_title: "Furniture Enquiry",
    furniture_body:
      "Share dimensions, finish preferences, and timeline - we'll craft a tailored quote for your piece.",
    furniture_cta: "Furniture Enquiry",
    consultation_title: "Home Consultation",
    consultation_body:
      "Plan rooms end-to-end with material guidance, layouts, and made-to-order furniture for your space.",
    consultation_cta: "Home Consultation",
    background_src: "/images/cta/materials-banner.png",
  },
  footer: {
    eyebrow: "Aakar Woodcraft",
    title: "Objects. Spaces. Stories.",
    tagline: "Contemporary wooden furniture and modular spaces - designed in India, shaped by hand.",
  },
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function mergeHomeContent(base: HomeContent, patch: unknown): HomeContent {
  if (!isObject(patch)) return base
  const next = structuredClone(base)
  for (const key of Object.keys(base) as (keyof HomeContent)[]) {
    const sectionPatch = patch[key]
    if (!isObject(sectionPatch)) continue
    next[key] = { ...next[key], ...sectionPatch } as HomeContent[typeof key]
  }
  return next
}

export function mergeHomeContentPatch(base: HomeContent, patch: unknown): HomeContent {
  return mergeHomeContent(base, patch)
}

export async function getHomeContent(options?: { draft?: boolean; previewToken?: string }): Promise<HomeContent> {
  noStore()
  const admin = createAdminClient()

  let useDraft = false
  if (options?.draft && options.previewToken) {
    const { data: tokenRow } = await admin
      .from("preview_tokens")
      .select("token")
      .eq("token", options.previewToken)
      .eq("scope", "home")
      .gt("expires_at", new Date().toISOString())
      .maybeSingle()
    useDraft = Boolean(tokenRow)
  }

  const { data, error } = await admin
    .from("site_content")
    .select("content, draft_content")
    .eq("id", "home")
    .maybeSingle()

  if (error || !data) return defaultHomeContent

  const published = mergeHomeContent(defaultHomeContent, data.content)
  if (!useDraft) return published
  return mergeHomeContent(published, data.draft_content)
}