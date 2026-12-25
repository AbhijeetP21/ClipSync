import { FileUp } from 'lucide-react'

// Full-screen hint shown while files are dragged over a page that accepts them.
export function DropOverlay({ show }: { show: boolean }) {
  if (!show) return null
  return (
    <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-background/80 p-6 backdrop-blur-sm">
      <div className="pop-in rounded-3xl border-2 border-dashed border-brand bg-card px-10 py-12 text-center shadow-lg">
        <FileUp className="mx-auto h-10 w-10 text-brand" aria-hidden="true" />
        <p className="mt-3 font-heading text-2xl font-bold">Drop to add</p>
        <p className="mt-1 text-muted-foreground">Images and PDFs, up to 10 MB each</p>
      </div>
    </div>
  )
}
