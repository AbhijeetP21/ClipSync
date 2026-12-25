import './globals.css'
import type { Metadata } from 'next'
import { ThemeProvider } from '@/components/theme-provider'
import { Toaster } from '@/components/ui/toaster'
import { AuthProvider } from '@/components/auth-provider'
import { AppShell } from '@/components/app-shell'
import { displayFont, bodyFont } from '@/lib/fonts'

const THEME_SCRIPT = `try{var t=localStorage.getItem('theme')||'system';var d=t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d)}catch(e){}`

export const metadata: Metadata = {
  title: 'ClipSync - Multi-Device Async Clipboard Manager',
  description: 'Sync text, code snippets, screenshots, and PDFs across devices in real time',
  robots: {
    index: true,
    follow: true,
  },
  verification: {
    google: 'F689XBw5zULTefZLqFgPZsWtJVDbvy0h8FhYspYSvoo',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${displayFont.variable} ${bodyFont.variable}`} suppressHydrationWarning>
      <head>
        {/* Apply the saved theme before first paint, so dark-mode visitors
            never see a flash of the light theme. Mirrors initializeTheme(). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="font-sans antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>
            <AppShell>{children}</AppShell>
            <Toaster />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}