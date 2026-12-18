import type { ElementType } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  Users, BookOpen, Grid3X3, Building2, FlaskConical, GraduationCap,
  CheckCircle2, AlertCircle, ArrowRight, Clock, ShieldCheck, Calendar
} from 'lucide-react'
import { api } from '../../lib/api'

interface DashboardResponse {
  summary: {
    faculty: number
    subjects: number
    divisions: number
    batches: number
    classrooms: number
    laboratories: number
    departments: number
    currentTerms: number
    timeSlots: number
    teachingAssignments: number
    availabilitySubmitted: number
    unresolvedConflicts: number
  }
  currentTerm: { id: string; year: string; semester: string } | null
  institution: { name: string; department: string; code: string }
  settings: {
    workingDays: string[]
    minStudentDailyHours: number
    maxStudentDailyHours: number
    practicalBlockSlots: number
    availabilityDeadlineDays: number
  } | null
  readiness: Array<{
    id: string
    label: string
    passed: boolean
    detail: string
    path: string
  }>
  divisionsBoard: Array<{
    id: string
    name: string
    year: number
    semester: number
    strength: number
    batches: string[]
    assignedTheoryHours: number
    assignedPracticalHours: number
    timetableStatus: string
  }>
  facultyWorkload: Array<{
    id: string
    employeeCode: string
    fullName: string
    email: string
    designation: string
    maxDailyHours: number
    maxWeeklyHours: number
    assignedWeeklyHours: number
    utilisationPct: number
    hasPortalAccount: boolean
  }>
}

function StatCard({ label, value, icon: Icon, color, to }: {
  label: string
  value: number
  icon: ElementType
  color: string
  to: string
}) {
  return (
    <Link
      to={to}
      className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex items-center gap-4 hover:shadow-md hover:border-[#1D6FE2]/30 transition-all"
    >
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-[#1A2B5F]">{value}</p>
        <p className="text-xs text-slate-500 font-medium">{label}</p>
      </div>
    </Link>
  )
}

function statusBadge(status: string) {
  const styles: Record<string, string> = {
    PUBLISHED: 'bg-[#E6F9ED] text-[#16A34A]',
    GENERATED: 'bg-[#EBF0FA] text-[#1D6FE2]',
    DRAFT: 'bg-amber-50 text-[#F59E0B]',
    NOT_STARTED: 'bg-slate-100 text-slate-500',
  }
  return (
    <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full ${styles[status] || styles.NOT_STARTED}`}>
      {status.replace('_', ' ')}
    </span>
  )
}

export default function CoordinatorDashboard() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: async () => {
      const res = await api.get('/dashboard/summary')
      return res.data.data as DashboardResponse
    },
  })

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-5 h-24 animate-pulse border border-slate-100" />
          ))}
        </div>
        <div className="grid lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl h-64 animate-pulse border border-slate-100" />
          <div className="bg-white rounded-2xl h-64 animate-pulse border border-slate-100" />
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center">
          <p className="text-red-600 font-medium">Failed to load dashboard data</p>
          <p className="text-red-400 text-sm mt-1">Ensure the backend server is running and the database is seeded.</p>
        </div>
      </div>
    )
  }

  const stats = [
    { label: 'Faculty Members', value: data.summary.faculty, icon: Users, color: 'bg-[#1D6FE2]', to: '/coordinator/faculty' },
    { label: 'Subjects', value: data.summary.subjects, icon: BookOpen, color: 'bg-[#F59E0B]', to: '/coordinator/subjects' },
    { label: 'Divisions', value: data.summary.divisions, icon: Grid3X3, color: 'bg-[#1A2B5F]', to: '/coordinator/divisions' },
    { label: 'Batches (E1–E3)', value: data.summary.batches, icon: GraduationCap, color: 'bg-[#F97316]', to: '/coordinator/divisions' },
    { label: 'Classrooms', value: data.summary.classrooms, icon: Building2, color: 'bg-[#16A34A]', to: '/coordinator/rooms-labs' },
    { label: 'Laboratories', value: data.summary.laboratories, icon: FlaskConical, color: 'bg-[#7C3AED]', to: '/coordinator/rooms-labs' },
  ]

  return (
    <div className="p-6 max-w-screen-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1A2B5F]">Coordinator Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {data.institution.name} — {data.institution.department}
            {data.currentTerm ? ` | Term: ${data.currentTerm.year} ${data.currentTerm.semester}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/coordinator/teaching-assignments"
            className="text-xs font-semibold bg-white border border-slate-200 hover:border-[#1D6FE2] text-[#1A2B5F] px-3.5 py-2 rounded-full transition-colors"
          >
            View Assignments ({data.summary.teachingAssignments})
          </Link>
          <Link
            to="/coordinator/generate"
            className="text-xs font-semibold bg-[#1D6FE2] hover:bg-[#155BC0] text-white px-4 py-2 rounded-full transition-colors"
          >
            CSP Engine Specs
          </Link>
        </div>
      </div>

      {/* DB-01 Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {stats.map((s) => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>

      {/* DB-02 Readiness Checklist + Department Rules */}
      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-[#1A2B5F] text-sm flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#1D6FE2]" />
              Pre-Generation Readiness Checklist (SRS DB-02)
            </h2>
            <span className="text-xs text-slate-400">
              {data.readiness.filter((r) => r.passed).length} / {data.readiness.length} ready
            </span>
          </div>
          <div className="space-y-2.5">
            {data.readiness.map((item) => (
              <Link
                key={item.id}
                to={item.path}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F7F9FC] hover:bg-[#EBF0FA]/60 border border-slate-100 transition-colors"
              >
                <div className="flex items-start gap-3">
                  {item.passed ? (
                    <CheckCircle2 className="w-5 h-5 text-[#16A34A] flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-[#F59E0B] flex-shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="text-xs font-semibold text-[#1A2B5F]">{item.label}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{item.detail}</p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
              </Link>
            ))}
          </div>
        </div>

        {/* Department Rules & Settings */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div>
            <h2 className="font-semibold text-[#1A2B5F] text-sm flex items-center gap-2 mb-4">
              <Clock className="w-4 h-4 text-[#1D6FE2]" />
              Department Policy ({data.institution.code})
            </h2>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Working Days</span>
                <span className="font-semibold text-[#1A2B5F]">
                  {data.settings?.workingDays.length ?? 6} Days (Mon–Sat)
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Student Daily Load</span>
                <span className="font-semibold text-[#1A2B5F]">
                  {data.settings?.minStudentDailyHours ?? 4}–{data.settings?.maxStudentDailyHours ?? 5} hrs / day
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Practical Block Size</span>
                <span className="font-semibold text-[#1A2B5F]">
                  {data.settings?.practicalBlockSlots ?? 2} consecutive slots
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Configured Time Slots</span>
                <span className="font-semibold text-[#1A2B5F]">{data.summary.timeSlots} slots/week</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Availability Deadline</span>
                <span className="font-semibold text-[#1A2B5F]">
                  {data.settings?.availabilityDeadlineDays ?? 3} days prior
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 p-3 rounded-xl bg-[#EBF0FA] text-[11px] text-[#1A2B5F]">
            <strong>Open Conflicts:</strong> {data.summary.unresolvedConflicts} unresolved &nbsp;•&nbsp;
            <strong>Availability:</strong> {data.summary.availabilitySubmitted}/{data.summary.faculty} submitted
          </div>
        </div>
      </div>

      {/* DB-04 Division Status Board + DB-06 Faculty Workload */}
      <div className="grid lg:grid-cols-2 gap-5">
        {/* Divisions Board */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-[#1A2B5F] text-sm flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#1D6FE2]" />
              S.Y.B.Tech Sem-I Division Board (SRS DB-04)
            </h2>
            <Link to="/coordinator/divisions" className="text-xs font-medium text-[#1D6FE2] hover:underline">
              Details
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-slate-400 border-b border-slate-100">
                  <th className="pb-2 font-medium">Div</th>
                  <th className="pb-2 font-medium">Strength</th>
                  <th className="pb-2 font-medium">Batches</th>
                  <th className="pb-2 font-medium">Theory / Lab</th>
                  <th className="pb-2 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.divisionsBoard.map((div) => (
                  <tr key={div.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 font-bold text-[#1A2B5F]">SE-{div.name}</td>
                    <td className="py-2.5 text-slate-600">{div.strength}</td>
                    <td className="py-2.5 text-slate-500">{div.batches.join(', ')}</td>
                    <td className="py-2.5 text-slate-600">
                      {div.assignedTheoryHours}h T + {div.assignedPracticalHours}h P
                    </td>
                    <td className="py-2.5 text-right">{statusBadge(div.timetableStatus)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Faculty Workload Overview */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-[#1A2B5F] text-sm flex items-center gap-2">
              <Users className="w-4 h-4 text-[#1D6FE2]" />
              Faculty Weekly Load vs Max (SRS DB-06)
            </h2>
            <Link to="/coordinator/faculty" className="text-xs font-medium text-[#1D6FE2] hover:underline">
              View all {data.summary.faculty}
            </Link>
          </div>
          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {data.facultyWorkload.map((f) => {
              const barColor =
                f.utilisationPct > 100
                  ? 'bg-red-500'
                  : f.utilisationPct >= 90
                  ? 'bg-[#F59E0B]'
                  : 'bg-[#1D6FE2]'
              return (
                <div key={f.id}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-[#1A2B5F]">
                      <span className="text-slate-400 mr-1.5">{f.employeeCode}</span>
                      {f.fullName}
                    </span>
                    <span className="text-slate-500 font-medium">
                      {f.assignedWeeklyHours} / {f.maxWeeklyHours} hrs ({f.utilisationPct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-[#EFF4FB] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${barColor}`}
                      style={{ width: `${Math.min(f.utilisationPct, 100)}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
