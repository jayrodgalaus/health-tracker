import { describe, expect, it } from 'vitest'
import {
  graphExportFilename, serializeGraphExport, type GraphExport
} from './trendGraphExport'

const daily: GraphExport = {
  title: 'Calories consumed',
  description: '2 of 3 dates have known values; 1 partial and 1 missing.',
  unit: 'kcal',
  points: [
    { date: '2026-01-01', value: 300.123456, text: '300.1 kcal' },
    { date: '2026-01-02', value: null, text: 'Not recorded / not assessable' },
    { date: '2026-01-03', value: 200, partial: true, text: 'At least 200 kcal' }
  ]
}

describe('per-graph local Text and JSON exports', () => {
  it('writes the exact visible title/description and selected date:value pairs to text', () => {
    expect(serializeGraphExport(daily, 'text')).toBe(
      'Calories consumed\n' +
      '2 of 3 dates have known values; 1 partial and 1 missing.\n' +
      '2026-01-01: 300.1 kcal\n' +
      '2026-01-02: Not recorded / not assessable\n' +
      '2026-01-03: At least 200 kcal\n'
    )
  })

  it('exports valid JSON with date-keyed values, exact precision, null and partial coverage', () => {
    const json = serializeGraphExport(daily, 'json')
    const parsed = JSON.parse(json)
    expect(parsed.title).toBe(daily.title)
    expect(parsed.description).toBe(daily.description)
    expect(parsed.unit).toBe('kcal')
    expect(parsed.data).toEqual({
      '2026-01-01': 300.123456,
      '2026-01-02': null,
      '2026-01-03': 200
    })
    expect(parsed.partialDates).toEqual(['2026-01-03'])
    expect(json).not.toContain('//')
  })

  it('preserves weekly activity fields instead of inventing one scalar value', () => {
    const weekly: GraphExport = {
      title: 'Weekly recorded activity',
      description: '1 calendar weeks; logged exercise minutes and strength days. Unknown duration is not zero.',
      points: [{
        date: '2025-12-29 – 2026-01-04',
        value: { loggedMinutes: null, strengthDays: 0, missingDurationEntries: 2 },
        text: 'Minutes not recorded · 0 strength days'
      }]
    }
    expect(serializeGraphExport(weekly, 'text')).toContain(
      '2025-12-29 – 2026-01-04: Minutes not recorded · 0 strength days'
    )
    expect(JSON.parse(serializeGraphExport(weekly, 'json')).data).toEqual({
      '2025-12-29 – 2026-01-04': {
        loggedMinutes: null, strengthDays: 0, missingDurationEntries: 2
      }
    })
  })

  it('does not invent values for an empty graph and creates stable filenames', () => {
    const empty: GraphExport = { title: 'Protein', description: 'No dates selected.', points: [] }
    expect(JSON.parse(serializeGraphExport(empty, 'json')).data).toEqual({})
    expect(serializeGraphExport(empty, 'text')).toBe('Protein\nNo dates selected.\n')
    expect(graphExportFilename('Estimated difference (consumed − expended)',
      '2026-01-01', '2026-01-03', 'json')).toBe(
      'health-tracker-estimated-difference-consumed-expended-2026-01-01-to-2026-01-03.json'
    )
    expect(graphExportFilename('Protein','2026-01-01','2026-01-03','text'))
      .toBe('health-tracker-protein-2026-01-01-to-2026-01-03.txt')
    expect(daily.points[1]?.value).toBeNull()
  })
})
