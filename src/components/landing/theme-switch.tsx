'use client'

import { useStore } from '@/lib/store'
import { Icons } from '@/components/icons'
import styles from './landing.module.css'

// System / Light / Dark switch for the public pages. It shares the app's saved
// theme (the app's account menu uses the same store), so a choice made in either
// place carries over.
const OPTIONS = [
  { value: 'system', label: 'Use device theme', Icon: Icons.monitor },
  { value: 'light', label: 'Light theme', Icon: Icons.sun },
  { value: 'dark', label: 'Dark theme', Icon: Icons.moon },
] as const

export function ThemeSwitch() {
  const theme = useStore((s) => s.theme)
  const setTheme = useStore((s) => s.setTheme)

  return (
    <div className={styles.themeSwitch} role="group" aria-label="Colour theme">
      {OPTIONS.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          className={styles.themeOption}
          aria-pressed={theme === value}
          aria-label={label}
          title={label}
          onClick={() => setTheme(value)}
        >
          <Icon className={styles.themeIcon} aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}
