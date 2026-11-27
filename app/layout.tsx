import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Inter, Press_Start_2P } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter-sans' })
const pixel = Press_Start_2P({ weight: '400', subsets: ['latin'], variable: '--font-press-2p' })

export const metadata: Metadata = {
  title: 'INTEL AI PC ARENA — The Real-Day Proof Test',
  description:
    'A retro virtual computer that lets you test-drive CPU, GPU and NPU roles with honest, clearly labelled demos. CMRIT x Intel | 1 Million Minds.',
  generator: 'v0.app',
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#050b1a',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${pixel.variable} bg-navy`}>
      <body className="font-sans antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
