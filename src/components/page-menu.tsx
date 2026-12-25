'use client'

import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'

const ITEM =
  'flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-accent'

// The "⋯" menu for a saved page: edit its name and emoji, or delete it.
export function PageMenu({
  pageName,
  onEdit,
  onDelete,
  className,
}: {
  pageName: string
  onEdit: () => void
  onDelete: () => void
  className?: string
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label={`Options for ${pageName}`}
        className={cn(
          'press grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors duration-200 hover:bg-accent hover:text-foreground data-[state=open]:bg-accent data-[state=open]:text-foreground',
          className
        )}
      >
        <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 w-56 origin-[var(--radix-dropdown-menu-content-transform-origin)] rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg pop-in"
        >
          <DropdownMenu.Item onSelect={onEdit} className={ITEM}>
            <Pencil className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            Edit name and emoji
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item onSelect={onDelete} className={cn(ITEM, 'text-danger-text')}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Delete page
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
