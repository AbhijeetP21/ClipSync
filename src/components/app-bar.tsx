'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Check, ChevronDown, LogOut, Monitor, Moon, Sun } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useStore } from '@/lib/store'
import { LogoMark } from '@/components/logo-mark'
import { cn } from '@/lib/utils'

// The signed-in app's only navigation: two destinations don't need a sidebar.
const TABS = [
  { name: 'Clipboard', href: '/clipboard' },
  { name: 'Saved', href: '/saved' },
]

const THEMES = [
  { value: 'system', label: 'Device setting', Icon: Monitor },
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
] as const

export function AppBar() {
  const pathname = usePathname() ?? ''
  const router = useRouter()
  const { signOut } = useAuth()
  const email = useStore((s) => s.auth.user?.email)
  const theme = useStore((s) => s.theme)
  const setTheme = useStore((s) => s.setTheme)

  const handleSignOut = async () => {
    await signOut()
    router.push('/login')
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 max-w-4xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
        <Link
          href="/clipboard"
          className="flex items-center gap-2 rounded-md font-heading text-xl font-bold tracking-tight transition-opacity duration-200 hover:opacity-75"
        >
          <LogoMark className="h-7 w-7" />
          <span className="max-[359px]:sr-only">ClipSync</span>
        </Link>

        <nav aria-label="Main" className="flex items-center gap-1 rounded-full border bg-card p-1">
          {TABS.map((tab) => {
            const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`)
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'rounded-full px-3.5 py-1.5 text-[0.9375rem] font-medium transition-colors duration-200 sm:px-4',
                  active
                    ? 'bg-foreground text-background'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                )}
              >
                {tab.name}
              </Link>
            )
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {/* Theme switch. Phones have no room for it here, so there it lives in
              the account menu instead. */}
          <div role="group" aria-label="Colour theme" className="hidden items-center gap-0.5 rounded-full border bg-card p-1 sm:flex">
            {THEMES.map(({ value, label, Icon }) => {
              const name = value === 'system' ? 'Use device theme' : `${label} theme`
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={theme === value}
                  aria-label={name}
                  title={name}
                  onClick={() => setTheme(value)}
                  className={cn(
                    'press grid h-8 w-8 place-items-center rounded-full transition-colors duration-200',
                    theme === value
                      ? 'bg-foreground text-background'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </button>
              )
            })}
          </div>

          <DropdownMenu.Root>
            <DropdownMenu.Trigger
              className="flex h-10 items-center gap-1.5 rounded-full border bg-card pl-1 pr-2.5 transition-colors duration-200 hover:bg-accent data-[state=open]:bg-accent"
              aria-label="Account"
            >
              <span
                aria-hidden="true"
                className="grid h-8 w-8 place-items-center rounded-full bg-brand-soft font-heading text-sm font-bold uppercase text-foreground"
              >
                {email?.[0] ?? '?'}
              </span>
              <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </DropdownMenu.Trigger>

            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                sideOffset={8}
                className="z-50 w-64 origin-[var(--radix-dropdown-menu-content-transform-origin)] rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg pop-in"
              >
                {email && (
                  <div className="px-2.5 pb-2 pt-1.5">
                    <p className="text-xs text-muted-foreground">Signed in as</p>
                    <p className="truncate text-sm font-medium" title={email}>
                      {email}
                    </p>
                  </div>
                )}
                {/* Wider screens show the theme switch in the bar itself. */}
                <DropdownMenu.Separator className="my-1 h-px bg-border sm:hidden" />
                <DropdownMenu.Label className="px-2.5 sm:hidden pb-1 pt-1.5 text-xs text-muted-foreground">Theme</DropdownMenu.Label>
                <DropdownMenu.RadioGroup className="sm:hidden" value={theme} onValueChange={(v) => setTheme(v as typeof theme)}>
                  {THEMES.map(({ value, label, Icon }) => (
                    <DropdownMenu.RadioItem
                      key={value}
                      value={value}
                      className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-accent"
                    >
                      <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      {label}
                      <DropdownMenu.ItemIndicator className="ml-auto">
                        <Check className="h-4 w-4" aria-hidden="true" />
                      </DropdownMenu.ItemIndicator>
                    </DropdownMenu.RadioItem>
                  ))}
                </DropdownMenu.RadioGroup>
                <DropdownMenu.Separator className="my-1 h-px bg-border" />
                <DropdownMenu.Item
                  onSelect={handleSignOut}
                  className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-accent"
                >
                  <LogOut className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  Sign out
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </div>
    </header>
  )
}
