import { Routes, Route, Navigate, useLocation, Link } from 'react-router-dom'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  LayoutDashboard, Users, BookOpen, Building2, Grid3X3,
  Clock, ClipboardList, Calendar, Zap, Table2,
  AlertTriangle, Download, FileText, Menu, LayoutGrid
} from 'lucide-react'
import InstitutionalHeader from '../../components/layout/InstitutionalHeader'
import Sidebar from '../../components/layout/Sidebar'
import ModuleLauncherGrid from '../../components/layout/ModuleLauncherGrid'
import SupportModal from '../../components/layout/SupportModal'
import CoordinatorDashboard from './CoordinatorDashboard'
import { FacultyPage, SubjectsPage, RoomsLabsPage, DivisionsPage } from './MasterDataViews'
import { TimeSlotsPage, TeachingAssignmentsPage, AvailabilityMonitorPage } from './PlanningViews'
import {
  GenerateTimetablePage,
  TimetableWorkspacePage,
  ConflictsPage,
  ExportPage,
  AuditLogsPage,
} from './SrsWorkflowViews'
import { api } from '../../lib/api'
import type { ModuleCard } from '../../components/layout/ModuleLauncherGrid'

export default function CoordinatorPortal() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [supportOpen, setSupportOpen] = useState(false)
  const location = useLocation()

  const { data: summaryData } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: async () => (await api.get('/dashboard/summary')).data.data as {
      summary?: {
        faculty?: number
        subjects?: number
        divisions?: number
        classrooms?: number
        laboratories?: number
        timeSlots?: number
        teachingAssignments?: number
        unresolvedConflicts?: number
      }
    },
  })

  const s = summaryData?.summary

  const modules: ModuleCard[] = [
    { id: 'dashboard', title: 'Dashboard', subtitle: 'Readiness & analytics', icon: LayoutDashboard, path: 'dashboard' },
    { id: 'faculty', title: 'Faculty', subtitle: 'Profiles & hour limits', badge: s?.faculty ? `${s.faculty}` : '20', icon: Users, path: 'faculty' },
    { id: 'subjects', title: 'Subjects', subtitle: 'S.Y.B.Tech Sem-I', badge: s?.subjects ? `${s.subjects}` : '10', icon: BookOpen, path: 'subjects' },
    { id: 'rooms-labs', title: 'Rooms & Labs', subtitle: 'Capacities & blocks', badge: s?.classrooms && s?.laboratories ? `${s.classrooms + s.laboratories}` : '10', icon: Building2, path: 'rooms-labs' },
    { id: 'divisions', title: 'Divisions & Batches', subtitle: 'Div A–G • E1/E2/E3', badge: s?.divisions ? `${s.divisions}` : '7', icon: Grid3X3, path: 'divisions' },
    { id: 'time-slots', title: 'Time Slots', subtitle: 'Mon–Sat • Recess/Lunch', badge: s?.timeSlots ? `${s.timeSlots}` : '48', icon: Clock, path: 'time-slots' },
    { id: 'teaching-assignments', title: 'Teaching Assignments', subtitle: 'Subject-faculty matrix', badge: s?.teachingAssignments ? `${s.teachingAssignments}` : '127', icon: ClipboardList, path: 'teaching-assignments' },
    { id: 'availability', title: 'Faculty Availability', subtitle: 'Weekly slot grid', icon: Calendar, path: 'availability' },
    { id: 'generate', title: 'Generate Timetable', subtitle: 'CSP 17 HC + 9 SC', icon: Zap, path: 'generate' },
    { id: 'workspace', title: 'Timetable Workspace', subtitle: 'College grid view', icon: Table2, path: 'workspace' },
    { id: 'conflicts', title: 'Conflicts', subtitle: 'Detector & publish gate', badge: s?.unresolvedConflicts !== undefined ? `${s.unresolvedConflicts}` : '0', icon: AlertTriangle, path: 'conflicts' },
    { id: 'export', title: 'Export', subtitle: 'A4 PDF & ExcelJS', icon: Download, path: 'export' },
    { id: 'audit', title: 'Audit Logs', subtitle: 'Activity trail', icon: FileText, path: 'audit' },
  ]

  const sidebarItems = modules.map((m) => ({ id: m.id, label: m.title, icon: m.icon, path: m.path }))

  const isLauncherIndex =
    location.pathname === '/coordinator' || location.pathname === '/coordinator/'

  return (
    <div className="min-h-screen bg-[#F7F9FC]">
      <InstitutionalHeader />

      <div className="flex">
        {!isLauncherIndex && (
          <Sidebar
            items={sidebarItems}
            isOpen={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
            isCollapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
            basePath="/coordinator"
          />
        )}

        <main className="flex-1 min-w-0">
          {!isLauncherIndex && (
            <div className="md:hidden flex items-center justify-between p-4 bg-white border-b border-slate-100">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  className="p-2 hover:bg-slate-100 rounded-lg"
                >
                  <Menu className="w-5 h-5 text-slate-600" />
                </button>
                <span className="text-sm font-medium text-slate-600">Coordinator Portal</span>
              </div>
              <Link
                to="/coordinator"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D6FE2] bg-[#EBF0FA] px-3 py-1.5 rounded-full"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                All Modules
              </Link>
            </div>
          )}

          <Routes>
            <Route
              index
              element={
                <ModuleLauncherGrid
                  modules={modules}
                  basePath="/coordinator"
                  portalLabel="Timetable Coordinator Portal"
                />
              }
            />
            <Route path="dashboard" element={<CoordinatorDashboard />} />
            <Route path="faculty" element={<FacultyPage />} />
            <Route path="subjects" element={<SubjectsPage />} />
            <Route path="rooms-labs" element={<RoomsLabsPage />} />
            <Route path="divisions" element={<DivisionsPage />} />
            <Route path="time-slots" element={<TimeSlotsPage />} />
            <Route path="teaching-assignments" element={<TeachingAssignmentsPage />} />
            <Route path="availability" element={<AvailabilityMonitorPage />} />
            <Route path="generate" element={<GenerateTimetablePage />} />
            <Route path="workspace" element={<TimetableWorkspacePage />} />
            <Route path="conflicts" element={<ConflictsPage />} />
            <Route path="export" element={<ExportPage />} />
            <Route path="audit" element={<AuditLogsPage />} />
            <Route path="*" element={<Navigate to="/coordinator" replace />} />
          </Routes>
        </main>
      </div>

      <button
        type="button"
        onClick={() => setSupportOpen(true)}
        className="fixed bottom-6 left-6 bg-[#1D6FE2] text-white text-sm font-medium px-4 py-2.5 rounded-full shadow-lg hover:bg-[#155BC0] transition-colors flex items-center gap-2 z-50"
      >
        <span className="w-2 h-2 bg-white rounded-full" />
        Support
      </button>

      <SupportModal isOpen={supportOpen} onClose={() => setSupportOpen(false)} />
    </div>
  )
}
