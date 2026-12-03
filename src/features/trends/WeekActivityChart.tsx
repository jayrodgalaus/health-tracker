import type { WeekTrend } from '../../domain/trends'
import type { GraphExport } from '../../domain/trendGraphExport'
import { TrendDownloadMenu } from './TrendDownloadMenu'

export function WeekActivityChart({
  weeks, rangeStart, rangeEnd
}: { weeks: readonly WeekTrend[]; rangeStart: string; rangeEnd: string }) {
  const maxMinutes = Math.max(1, ...weeks.map(week => week.loggedMinutes ?? 0))
  const title = 'Weekly recorded activity'
  const description = weeks.length + ' calendar weeks; logged exercise minutes and strength days. ' +
    'Unknown duration is not zero.'
  const textValue = (week: WeekTrend) =>
    (week.loggedMinutes === null
      ? week.missingDurationEntries ? 'Minutes not recorded' : 'No activity logged'
      : (week.missingDurationEntries ? 'At least ' : '') + week.loggedMinutes + ' min logged') +
    ' · ' + (week.strengthDays === null ? 'Strength days unknown' : week.strengthDays + ' strength days')
  const graph: GraphExport = {
    title, description,
    points: weeks.map(week => ({
      date: week.start + ' – ' + week.end,
      value: {
        loggedMinutes: week.loggedMinutes,
        strengthDays: week.strengthDays,
        missingDurationEntries: week.missingDurationEntries
      },
      text: textValue(week)
    }))
  }
  return <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4"
    aria-labelledby="activity-week-heading">
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <h3 id="activity-week-heading" className="font-bold">{title}</h3>
        <p className="mt-1 text-xs leading-5 text-slate-600">{description}</p>
      </div>
      <TrendDownloadMenu graph={graph} start={rangeStart} end={rangeEnd} />
    </div>
    {weeks.length === 0 && <p className="text-sm text-slate-600">No weeks selected.</p>}
    <ul className="space-y-4">
      {weeks.map(week => <li key={week.start} className="space-y-2">
        <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-700">
          <strong>{week.start} – {week.end}</strong>
          <span>{textValue(week)}</span>
        </div>
        {week.loggedMinutes !== null
          ? <div className="h-4 overflow-hidden rounded-full bg-slate-100" role="img"
              aria-label={(week.missingDurationEntries ? 'At least ' : '') + week.loggedMinutes + ' known exercise minutes' +
                (week.missingDurationEntries ? '; ' + week.missingDurationEntries + ' sessions without recorded minutes' : '')}>
              <div className="h-full rounded-full bg-emerald-600"
                style={{ width: week.loggedMinutes / maxMinutes * 100 + '%' }} />
            </div>
          : <div className="h-3 rounded-full border border-dashed border-slate-300" aria-label="No recorded exercise minutes" />}
        {week.missingDurationEntries > 0 && <p className="text-xs text-slate-600">
          {week.missingDurationEntries} distance-only session(s) have no recorded minutes.
        </p>}
      </li>)}
    </ul>
  </section>
}
