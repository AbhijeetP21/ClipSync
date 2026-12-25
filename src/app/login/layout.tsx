import type { Metadata } from 'next'
import landing from '@/components/landing/landing.module.css'
import { displayFont, bodyFont } from '@/components/landing/fonts'

export const metadata: Metadata = {
  title: 'Sign in - ClipSync',
  description: 'Sign in to ClipSync with Google or a link sent to your email. No password needed.',
}

// Gives the sign-in page the homepage's fonts, colours and light/dark tokens.
export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${landing.page} ${displayFont.variable} ${bodyFont.variable}`}>{children}</div>
  )
}
