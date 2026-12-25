'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/use-toast'
import { Icons } from '@/components/icons'
import landing from '@/components/landing/landing.module.css'
import { ThemeSwitch } from '@/components/landing/theme-switch'
import { FooterScene } from '@/components/landing/footer-scene'
import styles from './login.module.css'

export default function LoginPage() {
  const { signInWithMagicLink, signInWithGoogle, isLoading, error } = useAuth()
  const { toast } = useToast()
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [isMagicLinkLoading, setIsMagicLinkLoading] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)

  const handleMagicLinkSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    const address = email.trim()
    if (!address) {
      toast({
        title: 'Enter your email',
        description: 'Type the email address you want the sign-in link sent to.',
        variant: 'destructive',
      })
      return
    }

    setIsMagicLinkLoading(true)
    const success = await signInWithMagicLink(address)

    if (success) {
      setSentTo(address)
    } else {
      toast({
        title: 'The link was not sent',
        description: 'Something went wrong sending your sign-in link. Please try again.',
        variant: 'destructive',
      })
    }

    setIsMagicLinkLoading(false)
  }

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true)
    const success = await signInWithGoogle()

    if (!success) {
      toast({
        title: 'Google sign-in failed',
        description: 'Please try again, or use an email link instead.',
        variant: 'destructive',
      })
    }

    setIsGoogleLoading(false)
  }

  return (
    <div className={styles.shell}>
      <header className={styles.top}>
        <Link href="/" rel="home" className={styles.brand}>
          ClipSync
        </Link>
        <ThemeSwitch />
      </header>

      <main className={styles.main}>
        <div className={styles.panel}>
          {sentTo ? (
            <div className={styles.sent} role="status">
              <h1 className={styles.title}>Check your inbox</h1>
              <p className={styles.lede}>
                We sent a sign-in link to <strong className={styles.address}>{sentTo}</strong>. Open it
                on the device you want to sign in on.
              </p>
              <button
                type="button"
                className={styles.secondary}
                onClick={() => {
                  setSentTo(null)
                  setEmail('')
                }}
              >
                Use a different email
              </button>
            </div>
          ) : (
            <>
              <div className={styles.intro}>
                <h1 className={styles.title}>Sign in to ClipSync</h1>
                <p className={styles.lede}>No password needed. Continue with Google, or get a sign-in link by email.</p>
              </div>

              {error && (
                <p className={styles.error} role="alert">
                  {error}
                </p>
              )}

              <button
                type="button"
                className={styles.secondary}
                onClick={handleGoogleSignIn}
                disabled={isLoading || isGoogleLoading}
              >
                {isGoogleLoading ? (
                  <Icons.spinner className={`${styles.icon} animate-spin`} aria-hidden="true" />
                ) : (
                  <Icons.google className={styles.icon} aria-hidden="true" />
                )}
                {isGoogleLoading ? 'Opening Google…' : 'Continue with Google'}
              </button>

              <p className={styles.divider}>
                <span>or</span>
              </p>

              <form onSubmit={handleMagicLinkSignIn} className={styles.form}>
                <label className={styles.field}>
                  <span>Email</span>
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    inputMode="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </label>
                <button
                  type="submit"
                  className={`${landing.button} ${styles.submit}`}
                  disabled={isLoading || isMagicLinkLoading}
                >
                  {isMagicLinkLoading && <Icons.spinner className={`${styles.icon} animate-spin`} aria-hidden="true" />}
                  {isMagicLinkLoading ? 'Sending link…' : 'Email me a sign-in link'}
                </button>
              </form>

              <p className={styles.note}>New here? Signing in creates your account.</p>
            </>
          )}
        </div>
      </main>

      <FooterScene moving className={styles.scene} />
    </div>
  )
}
