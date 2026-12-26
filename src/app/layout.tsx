import './globals.css'
import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import Script from 'next/script'
import LinkOrigins from '@/components/LinkOrigins'
import ConsoleNote from '@/components/ConsoleNote'

import { GeistMono } from 'geist/font/mono'

const switzer = localFont({
  src: [
    { path: './fonts/Switzer-Medium.woff2', weight: '500', style: 'normal' },
    { path: './fonts/Switzer-Regular.woff2', weight: '400', style: 'normal' },
  ],
  variable: '--font-switzer',
  display: 'swap',
})

const themeScript = `try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`

export const metadata: Metadata = {
  metadataBase: new URL('https://agrimjaimini.com'),
  title: {
    default: 'Agrim Jaimini',
    template: '%s · Agrim Jaimini',
  },
  description: 'CS and math student at Cornell. I like learning how things work by building them.',
  openGraph: {
    title: 'Agrim Jaimini',
    description: 'CS and math student at Cornell. I like learning how things work by building them.',
    url: '/',
    siteName: 'Agrim Jaimini',
    type: 'website',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'Agrim Jaimini' }],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/og.png'],
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fbfbfa' },
    { media: '(prefers-color-scheme: dark)', color: '#141414' },
  ],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${switzer.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <head>
        {/* Apply a saved theme before first paint to avoid a flash */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {children}
        <ConsoleNote />
        <LinkOrigins />
        {/* Umami analytics: cookieless; production builds only, loaded once the page is idle */}
        {process.env.NODE_ENV === 'production' && (
          <Script
            src="https://cloud.umami.is/script.js"
            data-website-id="a376fd57-d8a4-4690-aac4-b9dad145932e"
            strategy="lazyOnload"
          />
        )}
      </body>
    </html>
  )
}
