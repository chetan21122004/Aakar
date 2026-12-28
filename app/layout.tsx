import React from "react"
import type { Metadata } from 'next'
import { Analytics } from '@vercel/analytics/next'
import { WhatsAppButton } from '@/components/whatsapp-button'
import { Providers } from '@/components/providers'
import { RouteTheme } from '@/components/route-theme'
import './globals.css'

export const metadata: Metadata = {
  title: 'Aakar Woodcraft | Custom Wooden Furniture for Modern Indian Homes',
  description: 'Handcrafted custom wooden furniture, artistic collections, and made-to-order pieces for modern Indian homes.',
  icons: {
    icon: '/aakar_mark.png',
    apple: '/aakar_mark.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="bg-background">
      <body className="font-sans antialiased bg-background text-foreground">
        <Providers>
          <RouteTheme>{children}</RouteTheme>
          <WhatsAppButton />
        </Providers>
        <Analytics />
      </body>
    </html>
  )
}
