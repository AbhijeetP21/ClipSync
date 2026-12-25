'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'

// Signed-in visitors skip the landing page and go straight to their clipboard.
export function RedirectIfSignedIn() {
  const router = useRouter()
  const { isAuthenticated, isLoading } = useAuth()

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace('/clipboard')
    }
  }, [isLoading, isAuthenticated, router])

  return null
}
