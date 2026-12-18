import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Table2, Calendar, Star, BarChart3, CheckCircle2, AlertCircle, Save } from 'lucide-react'
import { api } from '../../lib/api'

const DAY_ORDER = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'] as const

interface FacultyPortalData {
  faculty: {
    id: string
    employeeCode: string | null
    fullName: string
    email: string
    designation: string
    maxDailyHours: number
    maxWeeklyHours: number
    department: { code: string; name: string }
  } | null
  currentTerm: { id: string; year: string; semester: string } | null
  settings: {
    workingDays: string[]
    minStudentDailyHours: number
    maxStudentDailyHours: number
    practicalBlockSlots: number
    availabilityDeadlineDays: number
  } | null
  timeSlots: Array<{
    id: string
    slotNumber: number
    day: string
    startTime: string
    endTime: string
    type: 'LECTURE' | 'RECESS' | 'LUNCH'
  }>
  assignments: Array<{
    id: string
    hoursPerWeek: number
    subject: { id: string; code: string; name: string; type: string }
    division: { id: string; name: string; year: number; semester: number }
    batch: { id: string; name: string } | null
  }>
  availability: Array<{ timeSlotId: string; status: 'AVAILABLE' | 'UNAVAILABLE'; reason: string | null }>
  preferences: Array<{ timeSlotId: string; preference: 'PREFERRED' | 'NEUTRAL' | 'AVOID' }>
  publishedTimetable: { id: string; name: string; version: number; publishedAt: string | null } | null
  timetableEntries: Array<{
    id: string
    subject: { code: string; name: string }
    division: { name: string; semester: number }
    batch: { name: string } | null
    classroom: { code: string; name: string } | null
    laboratory: { code: string; name: string } | null
    timeSlot: { id: string; day: string; slotNumber: number }
  }>
  weekDate: string
}

function useFacultyPortalQuery() {
  return useQuery({
    queryKey: ['faculty-portal-me'],
    queryFn: async () => (await api.get('/faculty-portal/me')).data.data as FacultyPortalData,
  })
}

function LoadingState() {
  return <div className="p-6"><div className="h-72 bg-white rounded-2xl border border-slate-100 animate-pulse" /></div>
}

/* ============================================================================
 * 1. MY TIMETABLE (SRS FP-02 / W16)
 * ========================================================================== */
export function MyTimetablePage() {
  const { data, isLoading } = useFacultyPortalQuery()
  if (isLoading || !data) return <LoadingState />

  const mondaySlots = data.timeSlots.filter((s) => s.day === 'MONDAY').sort((a, b) => a.slotNumber - b.slotNumber)
  const todayIdx = new Date().getDay() - 1
  const todayName = DAY_ORDER[todayIdx] ?? null
  const entryMap = new Map(data.timetableEntries.map((e) => [e.timeSlot.id, e]))

  return (
    <div className="p-6 max-w-screen-2xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1A2B5F] flex items-center gap-2">
            <Table2 className="w-5 h-5 text-[#1D6FE2]" />
            My Weekly Timetable (SRS FP-02)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {data.faculty ? `${data.faculty.fullName} (${data.faculty.employeeCode}) • ` : ''}
            Displays only published timetable data for {data.currentTerm?.year} {data.currentTerm?.semester}
          </p>
        </div>
        <span
          className={`text-xs font-semibold px-3.5 py-1.5 rounded-full self-start ${
            data.publishedTimetable
              ? 'bg-[#E6F9ED] text-[#16A34A]'
              : 'bg-amber-50 text-[#F59E0B]'
          }`}
        >
          {data.publishedTimetable
            ? `Published v${data.publishedTimetable.version}`
            : 'Awaiting Timetable Publication'}
        </span>
      </div>

      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 overflow-x-auto">
        <table className="w-full text-xs border-collapse min-w-[780px]">
          <thead>
            <tr className="bg-[#EEF2FA] text-[#1A2B5F]">
              <th className="border border-slate-200 px-3 py-2 text-left">Day</th>
              {mondaySlots.map((s) => (
                <th key={s.id} className="border border-slate-200 px-2 py-2 text-center">
                  <div>{s.type === 'LECTURE' ? `P${s.slotNumber}` : s.type}</div>
                  <div className="text-[10px] font-normal text-slate-500">{s.startTime}–{s.endTime}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DAY_ORDER.map((day, idx) => {
              const rowSlots = data.timeSlots.filter((s) => s.day === day).sort((a, b) => a.slotNumber - b.slotNumber)
              const isToday = day === todayName
              return (
                <tr key={day} className={isToday ? 'bg-[#EFF4FB]/50' : ''}>
                  <td className="border border-slate-200 px-3 py-4 font-bold text-[#1A2B5F]">
                    {day.slice(0, 3)}
                    {isToday && <span className="ml-1.5 text-[9px] bg-[#1D6FE2] text-white px-1.5 py-0.5 rounded">Today</span>}
                  </td>
                  {rowSlots.map((slot) => {
                    if (slot.type !== 'LECTURE') {
                      if (idx !== 0) return null
                      return (
                        <td
                          key={slot.id}
                          rowSpan={6}
                          className="border border-slate-200 bg-slate-100 text-center font-bold text-slate-400 tracking-widest px-1"
                          style={{ writingMode: 'vertical-rl' }}
                        >
                          {slot.type}
                        </td>
                      )
                    }
                    const entry = entryMap.get(slot.id)
                    return (
                      <td key={slot.id} className="border border-slate-200 px-2 py-3 text-center">
                        {entry ? (
                          <div className="bg-[#EBF0FA] rounded-lg p-1.5">
                            <p className="font-bold text-[#1A2B5F]">{entry.subject.code}</p>
                            <p className="text-[10px] text-[#1D6FE2]">
                              SE-{entry.division.name} {entry.batch ? `(${entry.batch.name})` : ''}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {entry.classroom?.code || entry.laboratory?.code || ''}
                            </p>
                          </div>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ============================================================================
 * 2. MY AVAILABILITY (SRS FP-03 / W17)
 * ========================================================================== */
export function MyAvailabilityPage() {
  const queryClient = useQueryClient()
  const { data, isLoading } = useFacultyPortalQuery()
  const [draft, setDraft] = useState<Record<string, 'AVAILABLE' | 'UNAVAILABLE'>>({})
  const [feedback, setFeedback] = useState<string>('')

  useEffect(() => {
    if (!data) return
    const next: Record<string, 'AVAILABLE' | 'UNAVAILABLE'> = {}
    for (const slot of data.timeSlots) {
      if (slot.type === 'LECTURE') next[slot.id] = 'AVAILABLE'
    }
    for (const row of data.availability) {
      next[row.timeSlotId] = row.status
    }
    setDraft(next)
  }, [data])

  const mutation = useMutation({
    mutationFn: async () => {
      const entries = Object.entries(draft).map(([timeSlotId, status]) => ({ timeSlotId, status }))
      return api.put('/faculty-portal/availability', { weekDate: data?.weekDate, entries })
    },
    onSuccess: () => {
      setFeedback('Availability saved to database.')
      queryClient.invalidateQueries({ queryKey: ['faculty-portal-me'] })
    },
    onError: () => {
      setFeedback('Failed to save availability.')
    },
  })

  if (isLoading || !data) return <LoadingState />

  const mondaySlots = data.timeSlots.filter((s) => s.day === 'MONDAY').sort((a, b) => a.slotNumber - b.slotNumber)
  const unavailableCount = Object.values(draft).filter((v) => v === 'UNAVAILABLE').length

  const toggleSlot = (slotId: string) => {
    setFeedback('')
    setDraft((prev) => ({
      ...prev,
      [slotId]: prev[slotId] === 'UNAVAILABLE' ? 'AVAILABLE' : 'UNAVAILABLE',
    }))
  }

  return (
    <div className="p-6 max-w-screen-2xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1A2B5F] flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#1D6FE2]" />
            My Availability Grid (SRS FP-03)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Click any lecture slot to toggle Available / Unavailable • Recess &amp; Lunch slots are locked • Deadline: {data.settings?.availabilityDeadlineDays ?? 3} days prior
          </p>
        </div>

        <button
          type="button"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending}
          className="inline-flex items-center gap-2 bg-[#1D6FE2] hover:bg-[#155BC0] text-white text-xs font-semibold px-4 py-2.5 rounded-full transition-colors disabled:opacity-60 self-start"
        >
          <Save className="w-3.5 h-3.5" />
          {mutation.isPending ? 'Saving...' : 'Save Availability'}
        </button>
      </div>

      {feedback && (
        <div className="bg-[#E6F9ED] border border-[#16A34A]/30 text-[#16A34A] text-xs px-4 py-2.5 rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {feedback}
        </div>
      )}

      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 overflow-x-auto">
        <div className="flex items-center justify-between mb-3 text-xs text-slate-500">
          <span>Marked Unavailable: <strong className="text-[#1A2B5F]">{unavailableCount}</strong> lecture slots</span>
          <div className="flex gap-3">
            <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-[#E6F9ED] border border-[#16A34A]" /> Available</span>
            <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-100 border border-red-400" /> Unavailable</span>
          </div>
        </div>

        <table className="w-full text-xs border-collapse min-w-[760px]">
          <thead>
            <tr className="bg-[#EEF2FA] text-[#1A2B5F]">
              <th className="border border-slate-200 px-3 py-2 text-left">Day</th>
              {mondaySlots.map((s) => (
                <th key={s.id} className="border border-slate-200 px-2 py-2 text-center">
                  <div>{s.type === 'LECTURE' ? `S${s.slotNumber}` : s.type}</div>
                  <div className="text-[10px] font-normal text-slate-500">{s.startTime}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DAY_ORDER.map((day) => {
              const rowSlots = data.timeSlots.filter((s) => s.day === day).sort((a, b) => a.slotNumber - b.slotNumber)
              return (
                <tr key={day}>
                  <td className="border border-slate-200 px-3 py-2.5 font-bold text-[#1A2B5F]">{day.slice(0, 3)}</td>
                  {rowSlots.map((slot) => {
                    if (slot.type !== 'LECTURE') {
                      return (
                        <td key={slot.id} className="border border-slate-200 bg-slate-100 text-center text-[10px] font-semibold text-slate-400 px-2 py-2.5">
                          {slot.type}
                        </td>
                      )
                    }
                    const status = draft[slot.id] ?? 'AVAILABLE'
                    return (
                      <td key={slot.id} className="border border-slate-200 p-1 text-center">
                        <button
                          type="button"
                          onClick={() => toggleSlot(slot.id)}
                          className={`w-full py-2 rounded-lg font-semibold transition-colors ${
                            status === 'UNAVAILABLE'
                              ? 'bg-red-100 text-red-700 hover:bg-red-200'
                              : 'bg-[#E6F9ED] text-[#16A34A] hover:bg-emerald-100'
                          }`}
                        >
                          {status === 'UNAVAILABLE' ? 'Unavailable' : 'Available'}
                        </button>
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ============================================================================
 * 3. PREFERRED SLOTS (SRS FP-04 / W17)
 * ========================================================================== */
type PrefState = 'PREFERRED' | 'NEUTRAL' | 'AVOID'

export function PreferredSlotsPage() {
  const queryClient = useQueryClient()
  const { data, isLoading } = useFacultyPortalQuery()
  const [draft, setDraft] = useState<Record<string, PrefState>>({})
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null)

  useEffect(() => {
    if (!data) return
    const next: Record<string, PrefState> = {}
    for (const slot of data.timeSlots) {
      if (slot.type === 'LECTURE') next[slot.id] = 'NEUTRAL'
    }
    for (const row of data.preferences) {
      next[row.timeSlotId] = row.preference
    }
    setDraft(next)
  }, [data])

  const mutation = useMutation({
    mutationFn: async () => {
      const entries = Object.entries(draft).map(([timeSlotId, preference]) => ({ timeSlotId, preference }))
      return api.put('/faculty-portal/preferences', { entries })
    },
    onSuccess: () => {
      setFeedback({ type: 'ok', msg: 'Slot preferences saved (used for soft constraint SC-01 optimization).' })
      queryClient.invalidateQueries({ queryKey: ['faculty-portal-me'] })
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to save preferences.'
      setFeedback({ type: 'err', msg })
    },
  })

  if (isLoading || !data) return <LoadingState />

  const mondaySlots = data.timeSlots.filter((s) => s.day === 'MONDAY').sort((a, b) => a.slotNumber - b.slotNumber)
  const avoidCount = Object.values(draft).filter((v) => v === 'AVOID').length

  const cyclePref = (slotId: string) => {
    setFeedback(null)
    const order: PrefState[] = ['NEUTRAL', 'PREFERRED', 'AVOID']
    setDraft((prev) => {
      const cur = prev[slotId] ?? 'NEUTRAL'
      const next = order[(order.indexOf(cur) + 1) % order.length]
      return { ...prev, [slotId]: next }
    })
  }

  return (
    <div className="p-6 max-w-screen-2xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1A2B5F] flex items-center gap-2">
            <Star className="w-5 h-5 text-[#F59E0B]" />
            Preferred Teaching Slots (SRS FP-04)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Click slots to cycle: Neutral → Preferred → Avoid (max 10 Avoid slots allowed per SRS FP-04)
          </p>
        </div>

        <button
          type="button"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending || avoidCount > 10}
          className="inline-flex items-center gap-2 bg-[#1D6FE2] hover:bg-[#155BC0] text-white text-xs font-semibold px-4 py-2.5 rounded-full transition-colors disabled:opacity-50 self-start"
        >
          <Save className="w-3.5 h-3.5" />
          {mutation.isPending ? 'Saving...' : 'Save Preferences'}
        </button>
      </div>

      {feedback && (
        <div
          className={`text-xs px-4 py-2.5 rounded-xl flex items-center gap-2 border ${
            feedback.type === 'ok'
              ? 'bg-[#E6F9ED] border-[#16A34A]/30 text-[#16A34A]'
              : 'bg-red-50 border-red-200 text-red-600'
          }`}
        >
          {feedback.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {feedback.msg}
        </div>
      )}

      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 overflow-x-auto">
        <div className="flex items-center justify-between mb-3 text-xs">
          <span className={avoidCount > 10 ? 'text-red-600 font-bold' : 'text-slate-500'}>
            Avoid Slots Used: <strong>{avoidCount} / 10</strong>
          </span>
          <div className="flex gap-3 text-slate-500">
            <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-[#E6F9ED] border border-[#16A34A]" /> Preferred</span>
            <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-slate-100 border border-slate-300" /> Neutral</span>
            <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-100 border border-red-400" /> Avoid</span>
          </div>
        </div>

        <table className="w-full text-xs border-collapse min-w-[760px]">
          <thead>
            <tr className="bg-[#EEF2FA] text-[#1A2B5F]">
              <th className="border border-slate-200 px-3 py-2 text-left">Day</th>
              {mondaySlots.map((s) => (
                <th key={s.id} className="border border-slate-200 px-2 py-2 text-center">
                  <div>{s.type === 'LECTURE' ? `S${s.slotNumber}` : s.type}</div>
                  <div className="text-[10px] font-normal text-slate-500">{s.startTime}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DAY_ORDER.map((day) => {
              const rowSlots = data.timeSlots.filter((s) => s.day === day).sort((a, b) => a.slotNumber - b.slotNumber)
              return (
                <tr key={day}>
                  <td className="border border-slate-200 px-3 py-2.5 font-bold text-[#1A2B5F]">{day.slice(0, 3)}</td>
                  {rowSlots.map((slot) => {
                    if (slot.type !== 'LECTURE') {
                      return (
                        <td key={slot.id} className="border border-slate-200 bg-slate-100 text-center text-[10px] font-semibold text-slate-400 px-2 py-2.5">
                          {slot.type}
                        </td>
                      )
                    }
                    const pref = draft[slot.id] ?? 'NEUTRAL'
                    const cls =
                      pref === 'PREFERRED'
                        ? 'bg-[#E6F9ED] text-[#16A34A] hover:bg-emerald-100'
                        : pref === 'AVOID'
                        ? 'bg-red-100 text-red-700 hover:bg-red-200'
                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                    return (
                      <td key={slot.id} className="border border-slate-200 p-1 text-center">
                        <button
                          type="button"
                          onClick={() => cyclePref(slot.id)}
                          className={`w-full py-2 rounded-lg font-semibold transition-colors ${cls}`}
                        >
                          {pref === 'PREFERRED' ? 'Preferred' : pref === 'AVOID' ? 'Avoid' : 'Neutral'}
                        </button>
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ============================================================================
 * 4. MY WORKLOAD (SRS FP-05 / W18)
 * ========================================================================== */
export function MyWorkloadPage() {
  const { data, isLoading } = useFacultyPortalQuery()
  if (isLoading || !data) return <LoadingState />

  const totalAssigned = data.assignments.reduce((sum, a) => sum + a.hoursPerWeek, 0)
  const theoryHours = data.assignments.filter((a) => !a.batch).reduce((sum, a) => sum + a.hoursPerWeek, 0)
  const practicalHours = data.assignments.filter((a) => a.batch).reduce((sum, a) => sum + a.hoursPerWeek, 0)
  const maxWeekly = data.faculty?.maxWeeklyHours ?? 24
  const maxDaily = data.faculty?.maxDailyHours ?? 6
  const pct = maxWeekly > 0 ? Math.round((totalAssigned / maxWeekly) * 100) : 0

  return (
    <div className="p-6 max-w-screen-2xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#1A2B5F] flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-[#1D6FE2]" />
          My Assigned Workload (SRS FP-05)
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          {data.faculty ? `${data.faculty.fullName} (${data.faculty.employeeCode}) • ${data.faculty.department.name}` : 'Faculty Account'}
        </p>
      </div>

      {totalAssigned > maxWeekly && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-3 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          Assigned weekly load ({totalAssigned}h) exceeds configured weekly maximum ({maxWeekly}h).
        </div>
      )}

      {/* Workload Summary Cards */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <p className="text-xs text-slate-500 font-medium">Weekly Hours Assigned</p>
          <p className="text-2xl font-bold text-[#1A2B5F] mt-1">
            {totalAssigned} <span className="text-sm font-normal text-slate-400">/ {maxWeekly} hrs</span>
          </p>
          <div className="mt-3 h-2 bg-[#EFF4FB] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${pct >= 90 ? 'bg-[#F59E0B]' : 'bg-[#1D6FE2]'}`}
              style={{ width: `${Math.min(pct, 100)}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-400 mt-1.5">{pct}% of weekly capacity</p>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <p className="text-xs text-slate-500 font-medium">Theory vs Practical Split</p>
          <p className="text-2xl font-bold text-[#1A2B5F] mt-1">
            {theoryHours}h <span className="text-sm font-normal text-slate-400">Theory</span> + {practicalHours}h{' '}
            <span className="text-sm font-normal text-slate-400">Lab</span>
          </p>
          <p className="text-[11px] text-slate-400 mt-3">{data.assignments.length} active allocations</p>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <p className="text-xs text-slate-500 font-medium">Daily Maximum Rule (HC-06)</p>
          <p className="text-2xl font-bold text-[#1A2B5F] mt-1">
            {maxDaily} <span className="text-sm font-normal text-slate-400">hrs / day max</span>
          </p>
          <p className="text-[11px] text-slate-400 mt-3">Enforced automatically during CSP scheduling</p>
        </div>
      </div>

      {/* Subject Breakdown Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-[#EEF2FA] text-[#1A2B5F]">
            <tr>
              <th className="text-left px-4 py-3 font-semibold">Subject Code</th>
              <th className="text-left px-4 py-3 font-semibold">Subject Name</th>
              <th className="text-center px-4 py-3 font-semibold">Division</th>
              <th className="text-center px-4 py-3 font-semibold">Batch / Type</th>
              <th className="text-center px-4 py-3 font-semibold">Hours / Week</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.assignments.map((a) => (
              <tr key={a.id} className="hover:bg-[#F7F9FC]">
                <td className="px-4 py-3 font-bold text-[#1D6FE2]">{a.subject.code}</td>
                <td className="px-4 py-3 font-semibold text-[#1A2B5F]">{a.subject.name}</td>
                <td className="px-4 py-3 text-center">SE-{a.division.name} (Sem {a.division.semester})</td>
                <td className="px-4 py-3 text-center">
                  {a.batch ? (
                    <span className="bg-teal-50 text-teal-700 px-2.5 py-0.5 rounded-full font-medium">
                      Practical • {a.batch.name}
                    </span>
                  ) : (
                    <span className="bg-[#EBF0FA] text-[#1D6FE2] px-2.5 py-0.5 rounded-full font-medium">
                      Theory
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-center font-bold text-[#1A2B5F]">{a.hoursPerWeek} hrs</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
