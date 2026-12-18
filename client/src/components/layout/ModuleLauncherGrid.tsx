import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, LucideIcon } from 'lucide-react'

export interface ModuleCard {
  id: string
  title: string
  subtitle?: string
  badge?: string
  icon: LucideIcon
  path: string
  color?: string
}

interface Props {
  modules: ModuleCard[]
  basePath: string
  portalLabel?: string
  portalSummary?: string
}

export default function ModuleLauncherGrid({
  modules,
  basePath,
  portalLabel = 'Portal Modules',
  portalSummary = 'Zeal College of Engineering & Research, Pune • Dept. of Computer Engineering • Term 2026-27 (ODD)',
}: Props) {
  const [search, setSearch] = useState('')
  const navigate = useNavigate()

  const filtered = modules.filter(
    (m) =>
      m.title.toLowerCase().includes(search.toLowerCase()) ||
      (m.subtitle && m.subtitle.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div className="p-6 max-w-screen-2xl mx-auto">
      {/* Portal Context Strip */}
      <div className="text-center mb-5">
        <p className="text-[11px] font-bold uppercase tracking-widest text-[#F59E0B] mb-1">
          {portalLabel}
        </p>
        <p className="text-xs text-slate-500">{portalSummary}</p>
      </div>

      {/* Search */}
      <div className="flex justify-center mb-8">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Module"
            className="w-full bg-white border-b-2 border-slate-200 focus:border-[#1D6FE2] pl-10 pr-4 py-2.5 text-sm text-slate-700 outline-none transition-colors rounded-t-lg"
          />
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
        {filtered.map((module) => {
          const Icon = module.icon
          return (
            <button
              key={module.id}
              type="button"
              onClick={() => navigate(`${basePath}/${module.id}`)}
              className="rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-200 border border-slate-100 hover:scale-[1.03] group text-left flex flex-col justify-between"
              style={{ background: 'linear-gradient(180deg, #C7D4F5 0%, #E4EBFC 55%, #FFFFFF 100%)' }}
            >
              <div className="px-3.5 pt-4 pb-2">
                <div className="flex items-start justify-between gap-1.5">
                  <p className="font-semibold text-[#1A2B5F] text-xs leading-tight min-h-[2rem]">
                    {module.title}
                  </p>
                  {module.badge && (
                    <span className="text-[10px] font-semibold bg-white/80 text-[#1D6FE2] px-1.5 py-0.5 rounded-full flex-shrink-0">
                      {module.badge}
                    </span>
                  )}
                </div>
                {module.subtitle && (
                  <p className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">
                    {module.subtitle}
                  </p>
                )}
              </div>
              <div className="flex justify-center pb-4 pt-2">
                <div className="w-14 h-14 bg-white rounded-full shadow-sm flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Icon className="w-7 h-7 text-[#1D6FE2]" />
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-slate-400">
          <Search className="w-8 h-8 mx-auto mb-2" />
          <p className="text-sm">No modules found for "{search}"</p>
        </div>
      )}
    </div>
  )
}
