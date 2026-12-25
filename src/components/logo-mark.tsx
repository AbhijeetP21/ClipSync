import { cn } from '@/lib/utils'

// The ClipSync mark, the same drawing as the browser icon (src/app/icon.svg):
// a back card with the orange clip copied in front of it. Painted with the
// app's colour tokens, so it flips with the light/dark theme. Decorative:
// it always sits next to the written name.
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg className={cn('shrink-0', className)} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="15" className="fill-foreground" />
      <rect x="13" y="11" width="25" height="31" rx="6" fill="none" strokeWidth="4.5" className="stroke-background" />
      <rect x="25" y="22" width="27" height="32" rx="6.5" className="fill-brand" />
      <rect x="31" y="31" width="15" height="4" rx="2" className="fill-background" />
      <rect x="31" y="39.5" width="9.5" height="4" rx="2" className="fill-background" />
    </svg>
  )
}
