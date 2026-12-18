import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, Users, BookOpen, Building2, FlaskConical, Grid3X3, CheckCircle2 } from 'lucide-react'
import { api } from '../../lib/api'

function LoadingSkeleton() {
  return (
    <div className="p-6 space-y-4">
      <div className="h-8 w-56 bg-slate-200/70 rounded-lg animate-pulse" />
      <div className="h-64 bg-white rounded-2xl border border-slate-100 animate-pulse" />
    </div>
  )
}

/* ============================================================================
 * 1. FACULTY LIST (SRS W03 / FR-FAC-01)
 * ========================================================================== */
interface FacultyRow {
  id: string
  employeeCode: string | null
  fullName: string
  email: string
  designation: string
  maxDailyHours: number
  maxWeeklyHours: number
  assignedTheoryHours: number
  assignedPracticalHours: number
  assignedTotalHours: number
  assignmentCount: number
  hasAccount: boolean
}

export function FacultyPage() {
  const [search, setSearch] = useState('')
  const { data = [], isLoading } = useQuery({
    queryKey: ['master-faculty'],
    queryFn: async () => (await api.get('/master/faculty')).data.data as FacultyRow[],
  })

  if (isLoading) return <LoadingSkeleton />

  const filtered = data.filter(
    (f) =>
      f.fullName.toLowerCase().includes(search.toLowerCase()) ||
      (f.employeeCode ?? '').toLowerCase().includes(search.toLowerCase()) ||
      f.email.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="p-6 max-w-screen-2xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1A2B5F] flex items-center gap-2">
            <Users className="w-5 h-5 text-[#1D6FE2]" />
            Faculty Directory ({data.length})
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Department of Computer Engineering — daily/weekly workload limits &amp; S.Y.B.Tech Sem-I allocations (SRS FR-FAC-01)
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, code, email..."
            className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[#1D6FE2]"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-[#EEF2FA] text-[#1A2B5F]">
            <tr>
              <th className="text-left px-4 py-3 font-semibold">Code</th>
              <th className="text-left px-4 py-3 font-semibold">Faculty Name</th>
              <th className="text-left px-4 py-3 font-semibold">Email</th>
              <th className="text-center px-4 py-3 font-semibold">Daily Max</th>
              <th className="text-center px-4 py-3 font-semibold">Weekly Load</th>
              <th className="text-center px-4 py-3 font-semibold">Theory / Lab</th>
              <th className="text-center px-4 py-3 font-semibold">Portal Login</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((f) => {
              const pct = f.maxWeeklyHours > 0 ? Math.round((f.assignedTotalHours / f.maxWeeklyHours) * 100) : 0
              return (
                <tr key={f.id} className="hover:bg-[#F7F9FC]">
                  <td className="px-4 py-3 font-bold text-[#1D6FE2]">{f.employeeCode || '—'}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#1A2B5F]">{f.fullName}</p>
                    <p className="text-[11px] text-slate-400">{f.designation}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{f.email}</td>
                  <td className="px-4 py-3 text-center text-slate-700">{f.maxDailyHours}h/day</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col items-center gap-1">
                      <span className="font-semibold text-[#1A2B5F]">
                        {f.assignedTotalHours} / {f.maxWeeklyHours}h ({pct}%)
                      </span>
                      <div className="w-24 h-1.5 bg-[#EFF4FB] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${pct >= 90 ? 'bg-[#F59E0B]' : 'bg-[#1D6FE2]'}`}
                          style={{ width: `${Math.min(pct, 100)}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center text-slate-600">
                    {f.assignedTheoryHours}h T • {f.assignedPracticalHours}h P
                  </td>
                  <td className="px-4 py-3 text-center">
                    {f.hasAccount ? (
                      <span className="inline-flex items-center gap-1 bg-[#E6F9ED] text-[#16A34A] px-2.5 py-0.5 rounded-full font-medium">
                        <CheckCircle2 className="w-3 h-3" /> Active
                      </span>
                    ) : (
                      <span className="bg-slate-100 text-slate-500 px-2.5 py-0.5 rounded-full">Unlinked</span>
                    )}
                  </td>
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
 * 2. SUBJECTS LIST (SRS W04 / FR-SUB-01)
 * ========================================================================== */
interface SubjectRow {
  id: string
  code: string
  name: string
  type: 'THEORY' | 'PRACTICAL' | 'BOTH'
  theoryHoursPerWeek: number | null
  practicalHoursPerWeek: number | null
  semester: number
  totalAssignedHours: number
  allocationCount: number
}

export function SubjectsPage() {
  const [filter, setFilter] = useState<'ALL' | 'THEORY' | 'PRACTICAL'>('ALL')
  const { data = [], isLoading } = useQuery({
    queryKey: ['master-subjects'],
    queryFn: async () => (await api.get('/master/subjects')).data.data as SubjectRow[],
  })

  if (isLoading) return <LoadingSkeleton />

  const filtered = data.filter((s) => filter === 'ALL' || s.type === filter)

  return (
    <div className="p-6 max-w-screen-2xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1A2B5F] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#1D6FE2]" />
            Subjects Curriculum ({data.length})
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            S.Y.B.Tech Semester-I (Sem 3) theory courses &amp; laboratory courses across Divisions A–G
          </p>
        </div>
        <div className="flex gap-1.5 bg-white p-1 rounded-xl border border-slate-200 self-start">
          {(['ALL', 'THEORY', 'PRACTICAL'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filter === t ? 'bg-[#1D6FE2] text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t === 'ALL' ? 'All (10)' : t === 'THEORY' ? 'Theory (6)' : 'Practical (4)'}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-[#EEF2FA] text-[#1A2B5F]">
            <tr>
              <th className="text-left px-4 py-3 font-semibold">Code</th>
              <th className="text-left px-4 py-3 font-semibold">Subject Name</th>
              <th className="text-center px-4 py-3 font-semibold">Semester</th>
              <th className="text-center px-4 py-3 font-semibold">Component</th>
              <th className="text-center px-4 py-3 font-semibold">Hrs / Week</th>
              <th className="text-center px-4 py-3 font-semibold">Allocations</th>
              <th className="text-center px-4 py-3 font-semibold">Total Dept Hours</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((s) => (
              <tr key={s.id} className="hover:bg-[#F7F9FC]">
                <td className="px-4 py-3 font-bold text-[#1D6FE2]">{s.code}</td>
                <td className="px-4 py-3 font-semibold text-[#1A2B5F]">{s.name}</td>
                <td className="px-4 py-3 text-center text-slate-600">Sem {s.semester}</td>
                <td className="px-4 py-3 text-center">
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-medium ${
                      s.type === 'PRACTICAL'
                        ? 'bg-teal-50 text-teal-700'
                        : 'bg-[#EBF0FA] text-[#1D6FE2]'
                    }`}
                  >
                    {s.type}
                  </span>
                </td>
                <td className="px-4 py-3 text-center text-slate-700 font-medium">
                  {s.type === 'PRACTICAL'
                    ? `${s.practicalHoursPerWeek ?? 0}h / batch`
                    : `${s.theoryHoursPerWeek ?? 0}h / div`}
                </td>
                <td className="px-4 py-3 text-center text-slate-600">{s.allocationCount}</td>
                <td className="px-4 py-3 text-center font-bold text-[#1A2B5F]">{s.totalAssignedHours} hrs</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ============================================================================
 * 3. CLASSROOMS & LABORATORIES (SRS W05 / FR-ROOM-01 & FR-LAB-01)
 * ========================================================================== */
interface RoomsLabsResponse {
  classrooms: Array<{
    id: string
    name: string
    code: string
    capacity: number
    building: string | null
    floor: number | null
    hasProjector: boolean
  }>
  laboratories: Array<{
    id: string
    name: string
    code: string
    capacity: number
    building: string | null
    floor: number | null
    labType: string | null
  }>
}

export function RoomsLabsPage() {
  const [tab, setTab] = useState<'CLASSROOMS' | 'LABS'>('CLASSROOMS')
  const { data, isLoading } = useQuery({
    queryKey: ['master-rooms-labs'],
    queryFn: async () => (await api.get('/master/rooms-labs')).data.data as RoomsLabsResponse,
  })

  if (isLoading || !data) return <LoadingSkeleton />

  return (
    <div className="p-6 max-w-screen-2xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1A2B5F] flex items-center gap-2">
            {tab === 'CLASSROOMS' ? (
              <Building2 className="w-5 h-5 text-[#1D6FE2]" />
            ) : (
              <FlaskConical className="w-5 h-5 text-[#1D6FE2]" />
            )}
            Classrooms &amp; Laboratories
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Capacity rules: Classrooms ≥ 60 (division strength) • Laboratories ≥ 20 (batch strength E1/E2/E3)
          </p>
        </div>
        <div className="flex gap-1.5 bg-white p-1 rounded-xl border border-slate-200 self-start">
          <button
            type="button"
            onClick={() => setTab('CLASSROOMS')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              tab === 'CLASSROOMS' ? 'bg-[#1D6FE2] text-white' : 'text-slate-600'
            }`}
          >
            Classrooms ({data.classrooms.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('LABS')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              tab === 'LABS' ? 'bg-[#1D6FE2] text-white' : 'text-slate-600'
            }`}
          >
            Laboratories ({data.laboratories.length})
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {(tab === 'CLASSROOMS' ? data.classrooms : data.laboratories).map((item) => (
          <div key={item.id} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[11px] font-bold text-[#1D6FE2] bg-[#EBF0FA] px-2.5 py-0.5 rounded-full">
                  {item.code}
                </span>
                <h3 className="font-bold text-[#1A2B5F] mt-2">{item.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {item.building || 'Main Block'} {item.floor ? `• Floor ${item.floor}` : ''}
                </p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-[#1A2B5F]">{item.capacity}</p>
                <p className="text-[10px] text-slate-400 uppercase">Seats</p>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">
                {'labType' in item && item.labType ? `Type: ${item.labType}` : 'Theory Lecture Room'}
              </span>
              <span className="bg-[#E6F9ED] text-[#16A34A] px-2 py-0.5 rounded-full font-medium">
                Capacity OK
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ============================================================================
 * 4. DIVISIONS & BATCHES (SRS W06 / FR-STU-01)
 * ========================================================================== */
interface DivisionRow {
  id: string
  name: string
  year: number
  semester: number
  strength: number
  theoryHours: number
  practicalHours: number
  batches: Array<{ id: string; name: string; strength: number }>
}

export function DivisionsPage() {
  const { data = [], isLoading } = useQuery({
    queryKey: ['master-divisions'],
    queryFn: async () => (await api.get('/master/divisions')).data.data as DivisionRow[],
  })

  if (isLoading) return <LoadingSkeleton />

  return (
    <div className="p-6 max-w-screen-2xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#1A2B5F] flex items-center gap-2">
          <Grid3X3 className="w-5 h-5 text-[#1D6FE2]" />
          Divisions &amp; Practical Batches ({data.length})
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          S.Y.B.Tech (Year 2, Semester 3) — Each division (strength 60) splits evenly into E1, E2, E3 batches (20 each)
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {data.map((div) => {
          const batchSum = div.batches.reduce((acc, b) => acc + b.strength, 0)
          return (
            <div key={div.id} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-[#1A2B5F]">Division {div.name}</h3>
                  <p className="text-xs text-slate-500">Year {div.year} • Semester {div.semester}</p>
                </div>
                <span className="bg-[#EBF0FA] text-[#1D6FE2] font-bold text-xs px-3 py-1 rounded-full">
                  {div.strength} Students
                </span>
              </div>

              <div className="flex gap-2">
                {div.batches.map((b) => (
                  <div key={b.id} className="flex-1 bg-[#F7F9FC] border border-slate-200 rounded-xl p-2 text-center">
                    <p className="text-xs font-bold text-[#1A2B5F]">{b.name}</p>
                    <p className="text-[11px] text-slate-500">{b.strength}</p>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">
                  Load: <strong className="text-[#1A2B5F]">{div.theoryHours}h T</strong> +{' '}
                  <strong className="text-[#1A2B5F]">{div.practicalHours}h P</strong>
                </span>
                <span className={batchSum === div.strength ? 'text-[#16A34A] font-medium' : 'text-[#F59E0B]'}>
                  Sum: {batchSum}/{div.strength}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
