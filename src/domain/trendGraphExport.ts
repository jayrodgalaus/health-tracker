/** Exact chart-heading metadata and visible date/value pairs, without IndexedDB access. */
export type GraphPointValue = number | null | Record<string, number | null>
export interface GraphExportPoint {
  date: string
  value: GraphPointValue
  /** Same human-readable value as the chart's accessible dated-values list. */
  text: string
  /** True when numeric daily data are a lower-bound subtotal, not a complete total. */
  partial?: boolean
}
export interface GraphExport {
  title: string
  description: string
  unit?: string
  points: readonly GraphExportPoint[]
}

export type GraphExportFormat = 'text' | 'json'

/** Preserve source precision in JSON, and make missing dates explicit with null. */
export function serializeGraphExport(graph: GraphExport, format: GraphExportFormat): string {
  if (format === 'text') {
    return [graph.title, graph.description, ...graph.points.map(point =>
      point.date + ': ' + point.text)].join('\n') + '\n'
  }
  const data: Record<string, GraphPointValue> = {}
  for (const point of graph.points) data[point.date] = point.value
  const partialDates = graph.points.filter(point => point.partial).map(point => point.date)
  return JSON.stringify({
    title: graph.title,
    description: graph.description,
    ...(graph.unit ? { unit: graph.unit } : {}),
    data,
    ...(partialDates.length ? { partialDates } : {})
  }, null, 2) + '\n'
}

/** File naming is independent of account details or remote services. */
export function graphExportFilename(
  title: string, start: string, end: string, format: GraphExportFormat
): string {
  const safe = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'trend'
  return 'health-tracker-' + safe + '-' + start + '-to-' + end +
    (format === 'text' ? '.txt' : '.json')
}
