import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Zap, Table2, AlertTriangle, Download, FileText, ShieldCheck, CheckCircle2 } from 'lucide-react'
import { api } from '../../lib/api'
import {
  HARD_CONSTRAINTS,
  SOFT_CONSTRAINTS,
  GENERATION_STAGES,
  CONFLICT_CATALOG,
} from '../../data/srsSpec'

/* ============================================================================
 * 8. GENERATE TIMETABLE — CSP PIPELINE & 17+9 CONSTRAINTS (SRS Sec 14, 15, 26)
 * ========================================================================== */
export function GenerateTimetablePage() {
  const [tab, setTab] = useState<'HARD' | 'SOFT'>('HARD')
  const { data } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: async () => (await api.get('/dashboard/summary')).data.data as {
      readiness: Array<{ id: string; label: string; passed: boolean; detail: string }>
    },
  })

  return (
    <div className="p-6 max-w-screen-2xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1A2B5F] flex items-center gap-2">
            <Zap className="w-5 h-5 text-[#1D6FE2]" />
            CSP Timetable Generation Blueprint (SRS Sections 14 &amp; 26)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Target performance: 10 divisions in &lt;60s • 0 Hard Constraint violations • Worker-thread backtracking + Min-Conflicts repair
          </p>
        </div>
        <span className="inline-flex items-center gap-2 bg-[#EBF0FA] text-[#1D6FE2] text-xs font-semibold px-4 py-2 rounded-full self-start">
          <span className="w-2 h-2 bg-[#1D6FE2] rounded-full" />
          Solver Engine: Next Phase
        </span>
      </div>

      {/* 8-Stage Pipeline */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
        <h2 className="text-sm font-bold text-[#1A2B5F] mb-4">8-Stage Scheduling Pipeline</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {GENERATION_STAGES.map((s) => (
            <div key={s.step} className="bg-[#F7F9FC] border border-slate-100 rounded-xl p-3.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#1D6FE2]">
                Stage {s.step}
              </span>
              <h3 className="text-xs font-bold text-[#1A2B5F] mt-0.5">{s.title}</h3>
              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{s.detail}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Live Pre-flight Readiness */}
      {data?.readiness && (
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <h2 className="text-sm font-bold text-[#1A2B5F] mb-3">Live Pre-Flight Input Status</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {data.readiness.map((r) => (
              <div key={r.id} className="flex items-center gap-3 p-3 rounded-xl bg-[#F7F9FC] border border-slate-100">
                <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${r.passed ? 'text-[#16A34A]' : 'text-[#F59E0B]'}`} />
                <div>
                  <p className="text-xs font-semibold text-[#1A2B5F]">{r.label}</p>
                  <p className="text-[11px] text-slate-500">{r.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 17 Hard + 9 Soft Constraints Registry */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-[#1A2B5F] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#1D6FE2]" />
            Constraint Registry (SRS Section 15)
          </h2>
          <div className="flex gap-1.5 bg-[#F7F9FC] p-1 rounded-xl border border-slate-200 self-start">
            <button
              type="button"
              onClick={() => setTab('HARD')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                tab === 'HARD' ? 'bg-[#1D6FE2] text-white' : 'text-slate-600'
              }`}
            >
              17 Hard Constraints
            </button>
            <button
              type="button"
              onClick={() => setTab('SOFT')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                tab === 'SOFT' ? 'bg-[#1D6FE2] text-white' : 'text-slate-600'
              }`}
            >
              9 Soft Constraints
            </button>
          </div>
        </div>

        {tab === 'HARD' ? (
          <div className="grid md:grid-cols-2 gap-2.5">
            {HARD_CONSTRAINTS.map((hc) => (
              <div key={hc.id} className="p-3 rounded-xl border border-slate-100 bg-[#F7F9FC] flex gap-3">
                <span className="text-[11px] font-bold text-[#1D6FE2] bg-white px-2 py-0.5 rounded-md border border-slate-200 h-fit">
                  {hc.id}
                </span>
                <div>
                  <p className="text-xs font-bold text-[#1A2B5F]">
                    {hc.name} <span className="text-[10px] font-normal text-slate-400">({hc.category})</span>
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5">{hc.rule}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {SOFT_CONSTRAINTS.map((sc) => (
              <div key={sc.id} className="p-3 rounded-xl border border-slate-100 bg-[#F7F9FC] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-bold text-[#F59E0B] bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                    {sc.id}
                  </span>
                  <p className="text-xs text-[#1A2B5F]">{sc.rule}</p>
                </div>
                <span className="text-[11px] font-bold text-slate-500 flex-shrink-0">
                  Weight: {sc.defaultWeight}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/* ============================================================================
 * 9. TIMETABLE WORKSPACE PREVIEW (SRS W11)
 * ========================================================================== */
export function TimetableWorkspacePage() {
  const [view, setView] = useState<'DIVISION' | 'FACULTY' | 'ROOM' | 'LAB'>('DIVISION')
  const [selectedDiv, setSelectedDiv] = useState('A')

  const { data: subjects = [] } = useQuery({
    queryKey: ['master-subjects'],
    queryFn: async () => (await api.get('/master/subjects')).data.data as Array<{ code: string; name: string; type: string }>,
  })

  const cols = [
    { label: '09:00–10:00', type: 'LECTURE' },
    { label: '10:00–11:00', type: 'LECTURE' },
    { label: '11:00–11:15', type: 'RECESS' },
    { label: '11:15–12:15', type: 'LECTURE' },
    { label: '12:15–13:15', type: 'LECTURE' },
    { label: '13:15–14:00', type: 'LUNCH' },
    { label: '14:00–15:00', type: 'LECTURE' },
    { label: '15:00–16:00', type: 'LECTURE' },
  ]

  return (
    <div className="p-6 max-w-screen-2xl mx-auto space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1A2B5F] flex items-center gap-2">
            <Table2 className="w-5 h-5 text-[#1D6FE2]" />
            Timetable Workspace &amp; Grid Layout (SRS W11)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Drag-and-drop editing, live HC/SC validation, lock toggles, and publishing arrive in the Editor phase
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="flex gap-1 bg-white p-1 rounded-xl border border-slate-200">
            {(['DIVISION', 'FACULTY', 'ROOM', 'LAB'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                  view === v ? 'bg-[#1D6FE2] text-white' : 'text-slate-600'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
          {view === 'DIVISION' && (
            <select
              value={selectedDiv}
              onChange={(e) => setSelectedDiv(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-[#1A2B5F]"
            >
              {['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((d) => (
                <option key={d} value={d}>S.Y.B.Tech Div {d}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Traditional College Grid Blueprint */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100">
          <div>
            <p className="text-xs font-bold text-[#1A2B5F] uppercase">
              ZEAL COLLEGE OF ENGINEERING &amp; RESEARCH, PUNE — DEPT. OF COMPUTER ENGINEERING
            </p>
            <p className="text-xs text-slate-500">
              View: <strong>{view}</strong> {view === 'DIVISION' ? `(SE-${selectedDiv})` : ''} • Term: 2026-27 ODD • Status: Awaiting Generation
            </p>
          </div>
          <span className="text-[11px] font-semibold bg-amber-50 text-[#F59E0B] px-3 py-1 rounded-full">
            DRAFT PREVIEW SHELL
          </span>
        </div>

        <table className="w-full text-xs border-collapse min-w-[780px]">
          <thead>
            <tr className="bg-[#EEF2FA] text-[#1A2B5F]">
              <th className="border border-slate-300 px-3 py-2 text-left">Day</th>
              {cols.map((c) => (
                <th key={c.label} className="border border-slate-300 px-2 py-2 text-center">
                  <div>{c.type === 'LECTURE' ? c.label : c.type}</div>
                  {c.type !== 'LECTURE' && <div className="text-[10px] font-normal text-slate-500">{c.label}</div>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((day, idx) => (
              <tr key={day}>
                <td className="border border-slate-300 px-3 py-4 font-bold text-[#1A2B5F]">{day}</td>
                {cols.map((c) => {
                  if (c.type !== 'LECTURE') {
                    if (idx !== 0) return null
                    return (
                      <td
                        key={c.label}
                        rowSpan={6}
                        className="border border-slate-300 bg-slate-100 text-center font-bold text-slate-500 tracking-widest px-1"
                        style={{ writingMode: 'vertical-rl' }}
                      >
                        {c.type}
                      </td>
                    )
                  }
                  return (
                    <td key={c.label} className="border border-slate-300 px-2 py-4 text-center text-slate-300">
                      —
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>

        {subjects.length > 0 && (
          <div className="mt-4 pt-3 border-t border-slate-100">
            <p className="text-[11px] font-bold text-[#1A2B5F] mb-2">Subject Abbreviation Legend (Seeded):</p>
            <div className="flex flex-wrap gap-2">
              {subjects.map((s) => (
                <span key={s.code} className="text-[11px] bg-[#F7F9FC] border border-slate-200 px-2.5 py-1 rounded-lg text-slate-700">
                  <strong className="text-[#1D6FE2]">{s.code}</strong>: {s.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/* ============================================================================
 * 10. CONFLICTS CATALOG (SRS Sec 16 & W12)
 * ========================================================================== */
export function ConflictsPage() {
  return (
    <div className="p-6 max-w-screen-2xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1A2B5F] flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-[#1D6FE2]" />
            Conflict Detection Engine Catalog (SRS Section 16)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Publish Gate: Publishing is blocked if any unresolved HARD conflict exists; SOFT conflicts act as advisories
          </p>
        </div>
        <span className="bg-[#E6F9ED] text-[#16A34A] text-xs font-semibold px-3.5 py-1.5 rounded-full self-start">
          0 Unresolved Conflicts
        </span>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-[#EEF2FA] text-[#1A2B5F]">
            <tr>
              <th className="text-left px-4 py-3 font-semibold">Code</th>
              <th className="text-center px-4 py-3 font-semibold">Severity</th>
              <th className="text-left px-4 py-3 font-semibold">Detection Rule</th>
              <th className="text-left px-4 py-3 font-semibold">Automated Fix Suggestion</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {CONFLICT_CATALOG.map((c) => (
              <tr key={c.code} className="hover:bg-[#F7F9FC]">
                <td className="px-4 py-3 font-mono font-bold text-[#1A2B5F]">{c.code}</td>
                <td className="px-4 py-3 text-center">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      c.severity === 'HARD'
                        ? 'bg-red-50 text-red-600'
                        : 'bg-amber-50 text-[#F59E0B]'
                    }`}
                  >
                    {c.severity}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-700">{c.detector}</td>
                <td className="px-4 py-3 text-slate-500">{c.suggestion}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ============================================================================
 * 11. EXPORT FORMAT SPEC (SRS Sec 22 & W14)
 * ========================================================================== */
export function ExportPage() {
  return (
    <div className="p-6 max-w-screen-2xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#1A2B5F] flex items-center gap-2">
          <Download className="w-5 h-5 text-[#1D6FE2]" />
          Traditional College PDF &amp; Excel Export (SRS Section 22)
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Server-side generation (`pdfmake`/Puppeteer + `ExcelJS`) producing A4 Landscape division sheets &amp; abbreviation legends
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 space-y-3">
          <h2 className="text-sm font-bold text-[#1A2B5F]">PDF Export Specification (EX-01..EX-16)</h2>
          <ul className="space-y-2 text-xs text-slate-600 list-disc pl-4">
            <li>A4 Landscape, 10 mm margins, fits 1 division per page at 8–10 pt font.</li>
            <li>Vertical merged break columns labeled <strong>RECESS</strong> and <strong>LUNCH</strong>.</li>
            <li>Merged consecutive practical blocks listing batches stacked: <code>E1: SUB-P (FAC) LAB-1</code>.</li>
            <li>Footer includes <strong>Faculty Abbreviations</strong>, <strong>Subject Abbreviations</strong>, and signature lines (Timetable Coordinator, HoD, Principal).</li>
            <li>Filename pattern: <code>TT_CSE_3A_2026-27_v1.pdf</code> (with DRAFT watermark if unpublished).</li>
          </ul>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 space-y-3">
          <h2 className="text-sm font-bold text-[#1A2B5F]">Excel Workbook Specification (ExcelJS)</h2>
          <ul className="space-y-2 text-xs text-slate-600 list-disc pl-4">
            <li>One sheet per division (<code>III-A</code> .. <code>III-G</code>) plus <strong>Faculty Load</strong> and <strong>Abbreviations</strong> sheets.</li>
            <li>Merged cells for 2-slot practical blocks and break columns with frozen header rows.</li>
            <li>Views supported: Division, Faculty, Classroom, Laboratory, and combined Department Pack.</li>
            <li>Every export is recorded in <code>export_logs</code> with user, format, and view kind.</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

/* ============================================================================
 * 12. AUDIT LOGS (SRS NFR-AUD-01 & CP-16)
 * ========================================================================== */
interface AuditLogRow {
  id: string
  action: string
  entity: string
  entityId: string | null
  ipAddress: string | null
  createdAt: string
  user: { email: string; role: string } | null
}

export function AuditLogsPage() {
  const { data = [], isLoading } = useQuery({
    queryKey: ['master-audit-logs'],
    queryFn: async () => (await api.get('/master/audit-logs')).data.data as AuditLogRow[],
  })

  return (
    <div className="p-6 max-w-screen-2xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#1A2B5F] flex items-center gap-2">
          <FileText className="w-5 h-5 text-[#1D6FE2]" />
          System Audit Logs (SRS NFR-AUD-01)
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Tracks authentication events, master data changes, timetable edits, publishing, and exports
        </p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {isLoading ? (
          <div className="p-6 h-40 animate-pulse" />
        ) : data.length === 0 ? (
          <div className="p-10 text-center text-slate-500 text-xs space-y-2">
            <FileText className="w-8 h-8 text-[#1D6FE2] mx-auto" />
            <p className="font-semibold text-[#1A2B5F]">No audit log entries recorded yet</p>
            <p>Actions such as master data edits, timetable generation, publishing, and PDF/Excel exports will appear here automatically.</p>
          </div>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-[#EEF2FA] text-[#1A2B5F]">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Timestamp</th>
                <th className="text-left px-4 py-3 font-semibold">User</th>
                <th className="text-left px-4 py-3 font-semibold">Action</th>
                <th className="text-left px-4 py-3 font-semibold">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((log) => (
                <tr key={log.id} className="hover:bg-[#F7F9FC]">
                  <td className="px-4 py-3 text-slate-500">{new Date(log.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3 text-[#1A2B5F] font-medium">{log.user?.email ?? 'System'}</td>
                  <td className="px-4 py-3 font-mono text-[#1D6FE2]">{log.action}</td>
                  <td className="px-4 py-3 text-slate-600">{log.entity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
