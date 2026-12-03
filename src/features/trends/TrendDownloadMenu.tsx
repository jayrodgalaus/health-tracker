import { useEffect, useRef, useState } from 'react'
import {
  graphExportFilename, serializeGraphExport,
  type GraphExport, type GraphExportFormat
} from '../../domain/trendGraphExport'

/** Client-side download of only the graph data already displayed for this range. */
export function TrendDownloadMenu({
  graph, start, end
}: { graph: GraphExport; start: string; end: string }) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false)
    }
    function dismissEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', dismissOutside)
    document.addEventListener('keydown', dismissEscape)
    return () => {
      document.removeEventListener('pointerdown', dismissOutside)
      document.removeEventListener('keydown', dismissEscape)
    }
  }, [open])

  function download(format: GraphExportFormat) {
    setError('')
    try {
      const content = serializeGraphExport(graph, format)
      const blob = new Blob([content], {
        type: format === 'json' ? 'application/json;charset=utf-8' : 'text/plain;charset=utf-8'
      })
      const url = URL.createObjectURL(blob)
      try {
        const link = document.createElement('a')
        link.href = url
        link.download = graphExportFilename(graph.title, start, end, format)
        document.body.appendChild(link)
        link.click()
        link.remove()
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
      }
      setOpen(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not download this graph.')
    }
  }

  return <div ref={root} className="relative shrink-0">
    <button type="button" aria-label={'Download ' + graph.title + ' graph'}
      aria-haspopup="menu" aria-expanded={open}
      onClick={() => setOpen(value => !value)}
      className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-evergreen-700 hover:bg-evergreen-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-evergreen-700">
      <svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21"
        fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3v12m-4-4 4 4 4-4M4 17v3h16v-3" />
      </svg>
    </button>
    {open && <div role="menu" aria-label={'Download ' + graph.title}
      className="absolute right-0 top-full z-20 min-w-32 rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
      <button type="button" role="menuitem" onClick={() => download('text')}
        className="flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm font-semibold text-slate-800 hover:bg-evergreen-50">
        Text
      </button>
      <button type="button" role="menuitem" onClick={() => download('json')}
        className="flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm font-semibold text-slate-800 hover:bg-evergreen-50">
        JSON
      </button>
    </div>}
    {error && <p role="alert" className="absolute right-0 z-30 w-52 rounded-lg bg-rose-50 p-2 text-xs text-rose-900">
      {error}
    </p>}
  </div>
}
