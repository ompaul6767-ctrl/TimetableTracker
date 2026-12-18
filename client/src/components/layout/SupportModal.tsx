import { X, ShieldCheck, BookOpen, CheckCircle2, HelpCircle } from 'lucide-react';
import { ROLE_PERMISSIONS, GENERATION_STAGES } from '../../data/srsSpec';

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SupportModal({ isOpen, onClose }: SupportModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden border border-slate-100">
        <div className="bg-[#EEF2FA] px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-[#1D6FE2] rounded-xl flex items-center justify-center">
              <HelpCircle className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1A2B5F]">CTMS Help &amp; System Specification</h2>
              <p className="text-xs text-slate-500">Zeal College of Engineering &amp; Research, Pune — Dept. of Computer Engineering</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-500 transition-colors"
            aria-label="Close help modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 text-sm">
          {/* Quick workflow summary */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <BookOpen className="w-4 h-4 text-[#1D6FE2]" />
              <h3 className="font-semibold text-[#1A2B5F]">CTMS End-to-End Workflow (SRS Section 14)</h3>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {GENERATION_STAGES.slice(0, 6).map((s) => (
                <div key={s.step} className="bg-[#F7F9FC] border border-slate-100 rounded-xl p-3">
                  <p className="text-xs font-bold text-[#1D6FE2]">Stage {s.step}: {s.title}</p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{s.detail}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Role Permissions */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <ShieldCheck className="w-4 h-4 text-[#1D6FE2]" />
              <h3 className="font-semibold text-[#1A2B5F]">Role Permissions Matrix (SRS Section 6)</h3>
            </div>
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-[#EEF2FA] text-[#1A2B5F]">
                  <tr>
                    <th className="text-left px-3 py-2 font-semibold">Capability</th>
                    <th className="text-center px-2 py-2 font-semibold">Admin</th>
                    <th className="text-center px-2 py-2 font-semibold">Coordinator</th>
                    <th className="text-center px-2 py-2 font-semibold">Faculty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ROLE_PERMISSIONS.map((row) => (
                    <tr key={row.capability} className="bg-white">
                      <td className="px-3 py-2 text-slate-700">{row.capability}</td>
                      {[row.admin, row.coordinator, row.faculty].map((allowed, idx) => (
                        <td key={idx} className="text-center px-2 py-2">
                          {allowed ? (
                            <CheckCircle2 className="w-4 h-4 text-[#16A34A] inline" />
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Support Contacts */}
          <div className="bg-[#EBF0FA] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-[#1A2B5F]">Need account or password assistance?</p>
              <p className="text-xs text-slate-600">
                Contact the Department Timetable Coordinator (`coordinator@zeal.edu.in`) or IT Admin (`admin@zeal.edu.in`).
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="bg-[#1D6FE2] hover:bg-[#155BC0] text-white text-xs font-semibold px-4 py-2 rounded-full transition-colors self-start sm:self-center"
            >
              Got it
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
