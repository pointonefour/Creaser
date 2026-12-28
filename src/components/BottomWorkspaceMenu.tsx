import { Box, ClipboardList, LayoutGrid, Palette, PenTool } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { NavCapsulePosition } from '../utils/appSettings';
import type { WorkspaceView } from './Header';

interface BottomWorkspaceMenuProps {
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  position?: NavCapsulePosition;
}

const MENU_ITEMS: Array<{
  id: WorkspaceView;
  label: string;
  hint: string;
  icon: LucideIcon;
}> = [
  { id: 'dieline', label: '2D', hint: 'Dieline & cut sheet', icon: PenTool },
  { id: 'wrap', label: 'Wrap', hint: 'Overwrap & print', icon: Palette },
  { id: 'assembly3d', label: '3D', hint: 'Folded assembly', icon: Box },
  { id: 'compartment', label: 'Inserts', hint: 'Paper & foam dividers', icon: LayoutGrid },
  { id: 'spec', label: 'Spec', hint: 'BOM, nesting & project', icon: ClipboardList },
];

export function BottomWorkspaceMenu({
  activeView,
  onSelectView,
  position = 'bottom-center',
}: BottomWorkspaceMenuProps) {
  const isRail = position === 'left-rail' || position === 'right-rail';

  if (isRail) {
    const sideClass = position === 'left-rail' ? 'left-2' : 'right-2';
    return (
      <div
        className={`fixed ${sideClass} top-1/2 -translate-y-1/2 z-30 pointer-events-none flex items-center`}
      >
        <nav
          aria-label="Workbench navigation"
          className="pointer-events-auto flex flex-col items-center gap-1 p-1.5 rounded-3xl border border-[#6a5c47]/45 dark:border-[#3c414b]/80 backdrop-blur-md shadow-[0_14px_34px_-12px_rgba(24,20,16,0.5)] max-h-[calc(100dvh-7.5rem)] overflow-y-auto no-scrollbar"
          style={{
            background:
              'linear-gradient(165deg, rgba(40, 34, 27, 0.96) 0%, rgba(58, 49, 38, 0.94) 50%, rgba(30, 26, 21, 0.97) 100%)',
          }}
        >
          {MENU_ITEMS.map((item) => {
            const active = activeView === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                title={`${item.label} — ${item.hint}`}
                aria-label={`${item.label} workbench (${item.hint})`}
                aria-current={active ? 'page' : undefined}
                className={`w-[3.75rem] min-h-[3.1rem] px-1 py-1.5 rounded-2xl inline-flex flex-col items-center justify-center gap-0.5 shrink-0 transition-[background-color,color,box-shadow] duration-200 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3eee3] ${
                  active
                    ? 'fc-nav-active bg-gradient-to-b from-[#b45309] to-[#c96414] text-white shadow-[0_4px_14px_-2px_rgba(180,83,9,0.55)]'
                    : 'text-[#f3eee3]/85 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                <span className="text-[10px] leading-tight font-semibold tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    );
  }

  const alignClass =
    position === 'bottom-left'
      ? 'justify-start pl-3 sm:pl-5'
      : position === 'bottom-right'
        ? 'justify-end pr-3 sm:pr-5'
        : 'justify-center px-3';

  return (
    <div
      className={`fixed bottom-0 inset-x-0 z-30 h-[12rem] pointer-events-none flex items-end ${alignClass} pb-[max(0.85rem,env(safe-area-inset-bottom))]`}
      style={{
        background:
          'linear-gradient(to top, rgba(var(--fc-canvas-rgb), 0.84) 0%, rgba(var(--fc-canvas-rgb), 0.64) 18%, rgba(var(--fc-canvas-rgb), 0.40) 36%, rgba(var(--fc-canvas-rgb), 0.18) 56%, rgba(var(--fc-canvas-rgb), 0.05) 78%, rgba(var(--fc-canvas-rgb), 0) 100%)',
      }}
    >
      <nav
        aria-label="Workbench navigation"
        className="pointer-events-auto inline-flex items-center gap-1 p-1.5 rounded-full border border-[#6a5c47]/45 dark:border-[#3c414b]/75 backdrop-blur-md shadow-[0_14px_34px_-12px_rgba(24,20,16,0.5)] max-w-[calc(100vw-24px)] overflow-x-auto no-scrollbar"
        style={{
          background:
            'linear-gradient(125deg, rgba(40, 34, 27, 0.94) 0%, rgba(58, 49, 38, 0.92) 48%, rgba(30, 26, 21, 0.96) 100%)',
        }}
      >
        {MENU_ITEMS.map((item) => {
          const active = activeView === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              title={`${item.label} — ${item.hint}`}
              aria-label={`${item.label} workbench (${item.hint})`}
              aria-current={active ? 'page' : undefined}
              className={`h-11 rounded-full inline-flex items-center justify-center shrink-0 transition-[background-color,color,padding,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3eee3] ${
                active
                  ? 'fc-nav-active px-4 bg-gradient-to-r from-[#b45309] to-[#c96414] text-white shadow-[0_4px_14px_-2px_rgba(180,83,9,0.55)]'
                  : 'px-3 sm:px-3.5 text-[#f3eee3]/85 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
              <span
                className={`whitespace-nowrap overflow-hidden transition-[max-width,opacity,margin] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] text-xs font-semibold tracking-tight ${
                  active ? 'max-w-20 opacity-100 ml-2' : 'max-w-0 opacity-0 ml-0'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
