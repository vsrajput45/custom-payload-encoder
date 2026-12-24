import {
  BarChart3,
  Binary,
  FileCode2,
  FileSpreadsheet,
  GitCompareArrows,
  LayoutDashboard,
  ShieldAlert,
  Shuffle,
} from 'lucide-react';
import type { NavSection } from '../types/lab';

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  backendOnline: boolean;
  experimentCount: number;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  Icon: typeof Binary;
}> = [
  { id: 'encoding', label: 'Encoding Lab', Icon: Binary },
  { id: 'obfuscation', label: 'Obfuscation Lab', Icon: Shuffle },
  { id: 'detection', label: 'Detection Simulator', Icon: ShieldAlert },
  { id: 'compare', label: 'Comparative Analysis', Icon: GitCompareArrows },
  { id: 'reports', label: 'Saved Experiments', Icon: FileSpreadsheet },
  { id: 'input', label: 'Payload Input', Icon: FileCode2 },
  { id: 'analytics', label: 'Metrics & Charts', Icon: BarChart3 },
  { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
];

export function Sidebar({
  activeSection,
  onSelect,
  backendOnline,
  experimentCount,
}: SidebarProps) {
  return (
    <>
      <aside className="hidden w-[220px] shrink-0 flex-col justify-between border-r border-[#30363D] bg-[#161B22] md:flex">
        <div>
          <div className="flex items-center justify-between border-b border-[#30363D] px-3 py-2.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#E6EDF3]">
              <span
                className={`h-2 w-2 rounded-full ${backendOnline ? 'bg-[#3FB950]' : 'bg-[#D29922]'}`}
                aria-hidden="true"
              />
              {backendOnline ? 'READY' : 'CONNECTING'}
            </span>
            <span className="font-mono text-[11px] text-[#8B949E]">{experimentCount} saved</span>
          </div>

          <nav aria-label="Primary" className="py-2">
            <ul>
              {NAV_ITEMS.map(({ id, label, Icon }) => {
                const active = activeSection === id;
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => onSelect(id)}
                      aria-current={active ? 'page' : undefined}
                      className={`flex h-9 w-full items-center gap-2.5 border-l-2 px-3 text-left text-[13px] ${
                        active
                          ? 'border-[#2F81F7] bg-[#21262D] font-medium text-[#E6EDF3]'
                          : 'border-transparent text-[#8B949E] hover:bg-[#1C2128] hover:text-[#E6EDF3]'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${active ? 'text-[#2F81F7]' : 'text-[#8B949E]'}`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div className="border-t border-[#30363D] p-3 text-[11px] leading-relaxed text-[#8B949E]">
          Educational lab tool. Harmless test strings only; simulated signature detector.
        </div>
      </aside>

      <nav
        aria-label="Mobile Navigation"
        className="flex flex-wrap gap-1 border-b border-[#30363D] bg-[#161B22] px-3 py-2 md:hidden"
      >
        {NAV_ITEMS.map(({ id, label }) => {
          const active = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              aria-current={active ? 'page' : undefined}
              className={`h-8 rounded-[6px] border px-2.5 text-[12px] ${
                active
                  ? 'border-[#2F81F7] bg-[#2F81F7] font-medium text-white'
                  : 'border-[#30363D] bg-[#0D1117] text-[#8B949E]'
              }`}
            >
              {label}
            </button>
          );
        })}
      </nav>
    </>
  );
}
