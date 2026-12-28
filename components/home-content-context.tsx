"use client"

import { createContext, useContext, type ReactNode } from "react"
import { defaultHomeContent, type HomeContent } from "@/lib/home-content"

const HomeContentContext = createContext<HomeContent>(defaultHomeContent)

export function HomeContentProvider({
  content,
  children,
}: {
  content: HomeContent
  children: ReactNode
}) {
  return <HomeContentContext.Provider value={content}>{children}</HomeContentContext.Provider>
}

export function useHomeContent() {
  return useContext(HomeContentContext)
}