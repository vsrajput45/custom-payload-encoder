import {
  Activity,
  BarChart3,
  Binary,
  ChevronLeft,
  ChevronRight,
  FileCode2,
  FileSpreadsheet,
  GitCompareArrows,
  LayoutDashboard,
  ShieldAlert,
  ShieldCheck,
  Shuffle,
  X,
} from 'lucide-react';
import { motion } from 'framer-motion';
import type { NavSection } from '../types/lab';

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  backendOnline: boolean;
  experimentCount: number;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  shortDesc: string;
  Icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview Dashboard', shortDesc: 'SOC metrics & feed', Icon: LayoutDashboard },
  { id: 'input', label: 'Payload Input', shortDesc: 'Samples & validation', Icon: FileCode2 },
  { id: 'encoding', label: 'Encoding Lab', shortDesc: 'Base64 · XOR · ROT13', Icon: Binary },
  { id: 'obfuscation', label: 'Obfuscation Lab', shortDesc: '4 string transforms', Icon: Shuffle },
  { id: 'detection', label: 'Detection Simulator', shortDesc: '2-path inspection', Icon: ShieldAlert },
  { id: 'compare', label: 'Comparative Analysis', shortDesc: 'Side-by-side diff', Icon: GitCompareArrows },
  { id: 'analytics', label: 'Analytics & Insights', shortDesc: 'Interactive charts', Icon: BarChart3 },
  { id: 'reports', label: 'Reports & Exports', shortDesc: 'PDF · CSV · History', Icon: FileSpreadsheet },
];

export function Sidebar({
  activeSection,
  onSelect,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  backendOnline,
  experimentCount,
}: SidebarProps) {
  const sidebarBody = (
    <div className="flex h-full flex-col justify-between border-r border-white/10 bg-[#0B1120]/95 backdrop-blur-xl">
      <div>
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-4">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#00C8FF]/40 bg-gradient-to-br from-[#00C8FF]/20 to-[#3978FF]/20 shadow-lg shadow-[#00C8FF]/10">
              <ShieldCheck className="h-5 w-5 text-[#00C8FF]" aria-hidden="true" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold tracking-wider text-[#EAF2FF]">
                  PAYLOAD LAB
                </p>
                <p className="truncate text-[10px] font-medium tracking-widest text-[#8293AA]">
                  CYBERSECURITY RESEARCH
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar navigation' : 'Collapse sidebar navigation'}
            className="hidden min-h-8 min-w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-[#8293AA] transition hover:border-[#00C8FF]/40 hover:text-[#EAF2FF] lg:inline-flex"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-[#8293AA] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-3 pt-3">
          <div
            className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs ${
              backendOnline
                ? 'border-[#18C98B]/30 bg-[#18C98B]/10 text-[#18C98B]'
                : 'border-[#FFB547]/35 bg-[#FFB547]/10 text-[#FFB547]'
            }`}
          >
            <Activity className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {!collapsed && (
              <div className="flex flex-1 items-center justify-between font-mono text-[11px]">
                <span>{backendOnline ? 'LAB ONLINE' : 'RECONNECTING'}</span>
                <span className="text-[#8293AA]">{experimentCount} runs</span>
              </div>
            )}
          </div>
        </div>

        <nav aria-label="Primary" className="mt-4 px-2.5">
          <ul className="space-y-1">
            {NAV_ITEMS.map(({ id, label, shortDesc, Icon }) => {
              const active = activeSection === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(id);
                      onCloseMobile();
                    }}
                    aria-current={active ? 'page' : undefined}
                    title={collapsed ? label : undefined}
                    className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                      active
                        ? 'text-[#EAF2FF]'
                        : 'text-[#8293AA] hover:bg-white/[0.04] hover:text-[#EAF2FF]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="activeNavPill"
                        transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                        className="absolute inset-0 rounded-xl border border-[#00C8FF]/40 bg-gradient-to-r from-[#00C8FF]/15 via-[#3978FF]/10 to-transparent"
                      />
                    )}
                    <Icon
                      className={`relative z-10 h-4 w-4 shrink-0 ${
                        active ? 'text-[#00C8FF]' : 'text-[#8293AA] group-hover:text-[#00C8FF]'
                      }`}
                      aria-hidden="true"
                    />
                    {!collapsed && (
                      <div className="relative z-10 min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium leading-tight">{label}</p>
                        <p className="truncate text-[11px] text-[#8293AA]/80">{shortDesc}</p>
                      </div>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <div className="border-t border-white/10 p-3">
        {!collapsed ? (
          <div className="rounded-xl border border-[#3978FF]/20 bg-[#121E30]/70 p-3">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#00C8FF]">
              Controlled Sandbox
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#8293AA]">
              Text-only academic lab. Zero binary execution or real AV/EDR bypass.
            </p>
          </div>
        ) : (
          <div className="flex justify-center" title="Text-only academic sandbox">
            <ShieldCheck className="h-4 w-4 text-[#00C8FF]" aria-hidden="true" />
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden shrink-0 transition-all duration-200 lg:block ${
          collapsed ? 'w-20' : 'w-72'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarBody}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 h-full w-72">{sidebarBody}</aside>
        </div>
      )}
    </>
  );
}
