import type { SyncStatus } from '@/lib/realtime'
import { cn } from '@/lib/utils'

const COPY: Record<SyncStatus, { label: string; title: string; dot: string }> = {
  connecting: { label: 'Connecting', title: 'Connecting to live sync', dot: 'bg-amber-500' },
  live: { label: 'Live', title: 'Clips from your other devices appear here as they are added', dot: 'bg-emerald-500' },
  reconnecting: { label: 'Reconnecting', title: 'Live sync dropped and is reconnecting', dot: 'bg-amber-500' },
  offline: { label: 'Offline', title: 'You are offline. New clips will not sync until you reconnect', dot: 'bg-muted-foreground' },
  unavailable: {
    label: 'Not live',
    title: 'Live updates are switched off on the server. Clips still save; refresh to see ones added on other devices',
    dot: 'bg-muted-foreground',
  },
}

// The real state of the realtime connection, not a fixed label.
export function LiveStatus({ status }: { status: SyncStatus }) {
  const { label, title, dot } = COPY[status]
  return (
    <span
      role="status"
      title={title}
      className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-sm font-medium text-foreground"
    >
      <span className="sr-only">Sync status: </span>
      <span className="relative flex h-2 w-2" aria-hidden="true">
        {status === 'live' && (
          <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-60 motion-safe:animate-ping [animation-duration:2.4s]" />
        )}
        <span className={cn('relative inline-flex h-2 w-2 rounded-full', dot)} />
      </span>
      {label}
    </span>
  )
}
