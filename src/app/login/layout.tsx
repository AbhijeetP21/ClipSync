import type { Metadata } from 'next'
import landing from '@/components/landing/landing.module.css'

export const metadata: Metadata = {
  title: 'Sign in - ClipSync',
  description: 'Sign in to ClipSync with Google or a link sent to your email. No password needed.',
}

// Gives the sign-in page the homepage's colours and light/dark tokens.
// The fonts are loaded once for the whole site in the root layout.
export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={landing.page}>{children}</div>
  )
}
