import { Bricolage_Grotesque, Public_Sans } from 'next/font/google'

// Fonts for the public pages (homepage and sign-in). The app itself keeps Inter.
export const displayFont = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display' })
export const bodyFont = Public_Sans({ subsets: ['latin'], variable: '--font-body' })
