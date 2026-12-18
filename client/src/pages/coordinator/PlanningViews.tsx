import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Clock, ClipboardList, Calendar, CheckCircle2 } from 'lucide-react'
import { api } from '../../lib/api'

const DAY_ORDER = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'] as const

function LoadingBox() {
  return <div className="p-6"><div className="h-72 bg-white rounded-2xl border border-slate-100 animate-pulse" /></div>
}

/* ============================================================================
 * 5. TIME SLOTS SCHEDULE (SRS W07 / FR-SLOT-01..03)
 * ========================================================================== */
interface TimeSlotRow {
  id: string
  slotNumber: number
  day: string
  startTime: string
  endTime: string
  type: 'LECTURE' | 'RECESS' | 'LUNCH'
}

export function TimeSlotsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['master-time-slots'],
    queryFn: async () => (await api.get('/master/time-slots')).data.data as {
      timeSlots: TimeSlotRow[]
      settings: { workingDays: string[]; minStudentDailyHours: number; maxStudentDailyHours: number; practicalBlockSlots: number } | null
    },
  })

  if (isLoading || !data) return <LoadingBox />

  const mondaySlots = data.timeSlots.filter((s) => s.day === 'MONDAY').sort((a, b) => a.slotNumber - b.slotNumber)

  return (
    <div className="p-6 max-w-screen-2xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#1A2B5F] flex items-center gap-2">
          <Clock className="w-5 h-5 text-[#1D6FE2]" />
          Time Slots &amp; Daily Grid ({data.timeSlots.length} slots)
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          8 periods/day across Mon–Sat • Recess (11:00–11:15) &amp; Lunch (13:15–14:00) locked against scheduling (HC-14, HC-15)
        </p>
      </div>

      {/* Live Day Preview Strip (SRS W07) */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
        <h2 className="text-sm font-semibold text-[#1A2B5F] mb-3">Daily Slot Structure Preview</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {mondaySlots.map((slot) => {
            const isBreak = slot.type !== 'LECTURE'
            return (
              <div
                key={slot.id}
                className={`rounded-xl p-3 border text-center ${
                  slot.type === 'LUNCH'
                    ? 'bg-amber-50 border-amber-200'
                    : slot.type === 'RECESS'
                    ? 'bg-slate-100 border-slate-200'
                    : 'bg-[#EFF4FB] border-[#1D6FE2]/20'
                }`}
              >
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Slot {slot.slotNumber}
                </p>
                <p className="text-xs font-bold text-[#1A2B5F] mt-1">
                  {slot.startTime}–{slot.endTime}
                </p>
                <span
                  className={`inline-block mt-2 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                    isBreak ? 'bg-white text-slate-700' : 'bg-[#1D6FE2] text-white'
                  }`}
                >
                  {slot.type}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Working Days Summary */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 overflow-x-auto">
        <h2 className="text-sm font-semibold text-[#1A2B5F] mb-3">Configured Weekly Slot Matrix (Mon–Sat)</h2>
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-[#EEF2FA] text-[#1A2B5F]">
              <th className="text-left px-3 py-2.5 border border-slate-200 font-semibold">Day</th>
              {mondaySlots.map((s) => (
                <th key={s.id} className="px-2 py-2.5 border border-slate-200 text-center font-semibold">
                  <div>{s.type === 'LECTURE' ? `P${s.slotNumber}` : s.type}</div>
                  <div className="text-[10px] font-normal text-slate-500">{s.startTime}–{s.endTime}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DAY_ORDER.map((day) => {
              const rowSlots = data.timeSlots.filter((s) => s.day === day).sort((a, b) => a.slotNumber - b.slotNumber)
              return (
                <tr key={day}>
                  <td className="px-3 py-2.5 border border-slate-200 font-bold text-[#1A2B5F]">{day.slice(0, 3)}</td>
                  {rowSlots.map((s) => (
                    <td
                      key={s.id}
                      className={`px-2 py-2.5 border border-slate-200 text-center ${
                        s.type === 'LECTURE' ? 'text-[#16A34A] font-medium' : 'bg-slate-100 text-slate-500 font-semibold'
                      }`}
                    >
                      {s.type === 'LECTURE' ? 'Available' : s.type}
                    </td>
                  ))}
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
 * 6. TEACHING ASSIGNMENTS MATRIX (SRS W08 / FR-SUB-02)
 * ========================================================================== */
interface AssignmentData {
  assignments: Array<{
    id: string
    hoursPerWeek: number
    faculty: { id: string; employeeCode: string | null; fullName: string }
    subject: { id: string; code: string; name: string; type: string }
    division: { id: string; name: string; year: number; semester: number }
    batch: { id: string; name: string } | null
  }>
  divisions: Array<{ id: string; name: string; batches: Array<{ id: string; name: string }> }>
  subjects: Array<{ id: string; code: string; name: string; type: string }>
}

export function TeachingAssignmentsPage() {
  const [selectedDivId, setSelectedDivId] = useState<string>('')
  const { data, isLoading } = useQuery({
    queryKey: ['master-teaching-assignments'],
    queryFn: async () => (await api.get('/master/teaching-assignments')).data.data as AssignmentData,
  })

  const activeDivision = useMemo(() => {
    if (!data?.divisions.length) return null
    return data.divisions.find((d) => d.id === selectedDivId) ?? data.divisions[0]
  }, [data, selectedDivId])

  if (isLoading || !data) return <LoadingBox />

  const divAssignments = activeDivision
    ? data.assignments.filter((a) => a.division.id === activeDivision.id)
    : []

  return (
    <div className="p-6 max-w-screen-2xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1A2B5F] flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-[#1D6FE2]" />
            Teaching Assignment Matrix ({data.assignments.length} total)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Select a division to inspect Theory and E1 / E2 / E3 Practical faculty allocations (SRS W08)
          </p>
        </div>

        {/* Division selector pills */}
        <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200">
          {data.divisions.map((div) => (
            <button
              key={div.id}
              type="button"
              onClick={() => setSelectedDivId(div.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeDivision?.id === div.id
                  ? 'bg-[#1D6FE2] text-white'
                  : 'text-slate-600 hover:bg-[#EFF4FB]'
              }`}
            >
              Div {div.name}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-[#EEF2FA] text-[#1A2B5F]">
            <tr>
              <th className="text-left px-4 py-3 font-semibold">Subject</th>
              <th className="text-left px-4 py-3 font-semibold">Theory (Whole Div)</th>
              <th className="text-left px-4 py-3 font-semibold">Batch E1</th>
              <th className="text-left px-4 py-3 font-semibold">Batch E2</th>
              <th className="text-left px-4 py-3 font-semibold">Batch E3</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.subjects.map((sub) => {
              const theory = divAssignments.find((a) => a.subject.id === sub.id && !a.batch)
              const batchCell = (bName: string) => {
                const matches = divAssignments.filter((a) => a.subject.id === sub.id && a.batch?.name === bName)
                if (!matches.length) return <span className="text-slate-300">—</span>
                return (
                  <div className="space-y-1">
                    {matches.map((m) => (
                      <div key={m.id} className="bg-teal-50/70 border border-teal-100 rounded-lg px-2 py-1">
                        <span className="font-semibold text-[#1A2B5F]">{m.faculty.fullName}</span>
                        <span className="text-[10px] text-teal-700 ml-1.5">
                          ({m.faculty.employeeCode}, {m.hoursPerWeek}h)
                        </span>
                      </div>
                    ))}
                  </div>
                )
              }

              return (
                <tr key={sub.id} className="hover:bg-[#F7F9FC]">
                  <td className="px-4 py-3">
                    <span className="font-bold text-[#1D6FE2] mr-1.5">{sub.code}</span>
                    <span className="font-semibold text-[#1A2B5F]">{sub.name}</span>
                  </td>
                  <td className="px-4 py-3">
                    {theory ? (
                      <div className="bg-[#EFF4FB] border border-[#1D6FE2]/20 rounded-lg px-2.5 py-1 inline-block">
                        <span className="font-semibold text-[#1A2B5F]">{theory.faculty.fullName}</span>
                        <span className="text-[10px] text-[#1D6FE2] ml-1.5">
                          ({theory.faculty.employeeCode}, {theory.hoursPerWeek}h)
                        </span>
                      </div>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">{batchCell('E1')}</td>
                  <td className="px-4 py-3">{batchCell('E2')}</td>
                  <td className="px-4 py-3">{batchCell('E3')}</td>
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
 * 7. FACULTY AVAILABILITY MONITOR (SRS W09 / FR-AVL-01)
 * ========================================================================== */
interface AvailabilityResponse {
  faculty: Array<{ id: string; employeeCode: string | null; fullName: string; email: string }>
  timeSlots: TimeSlotRow[]
  availabilities: Array<{ facultyId: string; timeSlotId: string; status: 'AVAILABLE' | 'UNAVAILABLE' }>
}

export function AvailabilityMonitorPage() {
  const [selectedFacultyId, setSelectedFacultyId] = useState<string>('')
  const { data, isLoading } = useQuery({
    queryKey: ['master-availability'],
    queryFn: async () => (await api.get('/master/availability')).data.data as AvailabilityResponse,
  })

  if (isLoading || !data) return <LoadingBox />

  const activeFaculty = data.faculty.find((f) => f.id === selectedFacultyId) ?? data.faculty[0]
  const mondaySlots = data.timeSlots.filter((s) => s.day === 'MONDAY').sort((a, b) => a.slotNumber - b.slotNumber)
  const statusMap = new Map(
    data.availabilities
      .filter((a) => a.facultyId === activeFaculty?.id)
      .map((a) => [a.timeSlotId, a.status])
  )

  return (
    <div className="p-6 max-w-screen-2xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#1A2B5F] flex items-center gap-2">
          <Calendar className="w-5 h-5 text-[#1D6FE2]" />
          Faculty Availability Monitor (SRS W09)
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Per SRS Section 14, faculty without explicit UNAVAILABLE marks default to fully available for scheduling
        </p>
      </div>

      <div className="grid lg:grid-cols-4 gap-5">
        {/* Faculty Picker */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 max-h-[520px] overflow-y-auto space-y-1.5">
          <p className="text-xs font-bold text-[#1A2B5F] px-2 mb-2">Select Faculty ({data.faculty.length})</p>
          {data.faculty.map((f) => {
            const hasEntries = data.availabilities.some((a) => a.facultyId === f.id)
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setSelectedFacultyId(f.id)}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-colors flex items-center justify-between ${
                  activeFaculty?.id === f.id
                    ? 'bg-[#EBF0FA] text-[#1D6FE2] font-semibold'
                    : 'hover:bg-slate-50 text-slate-700'
                }`}
              >
                <span className="truncate">
                  {f.employeeCode} • {f.fullName}
                </span>
                {hasEntries && <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] flex-shrink-0" />}
              </button>
            )
          })}
        </div>

        {/* Weekly Grid */}
        <div className="lg:col-span-3 bg-white rounded-2xl p-5 shadow-sm border border-slate-100 overflow-x-auto">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-[#1A2B5F]">
              {activeFaculty?.fullName} ({activeFaculty?.employeeCode})
            </h2>
            <div className="flex gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-[#E6F9ED] border border-[#16A34A]" /> Available</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-red-100 border border-red-400" /> Unavailable</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-slate-200" /> Break</span>
            </div>
          </div>

          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#EEF2FA] text-[#1A2B5F]">
                <th className="px-3 py-2 border border-slate-200 text-left">Day</th>
                {mondaySlots.map((s) => (
                  <th key={s.id} className="px-2 py-2 border border-slate-200 text-center">
                    <div>{s.type === 'LECTURE' ? `S${s.slotNumber}` : s.type}</div>
                    <div className="text-[10px] font-normal text-slate-500">{s.startTime}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DAY_ORDER.map((day) => {
                const daySlots = data.timeSlots.filter((s) => s.day === day).sort((a, b) => a.slotNumber - b.slotNumber)
                return (
                  <tr key={day}>
                    <td className="px-3 py-2.5 border border-slate-200 font-bold text-[#1A2B5F]">{day.slice(0, 3)}</td>
                    {daySlots.map((slot) => {
                      if (slot.type !== 'LECTURE') {
                        return (
                          <td key={slot.id} className="px-2 py-2.5 border border-slate-200 bg-slate-100 text-center text-[10px] font-semibold text-slate-400">
                            {slot.type}
                          </td>
                        )
                      }
                      const status = statusMap.get(slot.id) ?? 'AVAILABLE'
                      return (
                        <td
                          key={slot.id}
                          className={`px-2 py-2.5 border border-slate-200 text-center font-medium ${
                            status === 'UNAVAILABLE'
                              ? 'bg-red-50 text-red-600'
                              : 'bg-[#E6F9ED]/60 text-[#16A34A]'
                          }`}
                        >
                          {status === 'UNAVAILABLE' ? 'Off' : 'Avail'}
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
    </div>
  )
}
