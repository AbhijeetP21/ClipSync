import { Bricolage_Grotesque, Public_Sans } from 'next/font/google'

// Site-wide fonts, loaded once in the root layout: Bricolage Grotesque for
// headings (Tailwind `font-heading`) and Public Sans for body text (`font-sans`).
export const displayFont = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display' })
export const bodyFont = Public_Sans({ subsets: ['latin'], variable: '--font-body' })
