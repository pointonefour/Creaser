import { Box, ClipboardList, LayoutGrid, Palette, PenTool } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { NavCapsulePosition } from '../utils/appSettings';
import type { WorkspaceView } from './Header';

interface BottomWorkspaceMenuProps {
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  position?: NavCapsulePosition;
}

const items: Array<{ id: WorkspaceView; label: string; hint: string; icon: LucideIcon }> = [
  { id: 'dieline', label: '2D', hint: 'Dieline and cut sheet', icon: PenTool },
  { id: 'wrap', label: 'Wrap', hint: 'Overwrap and print', icon: Palette },
  { id: 'assembly3d', label: '3D', hint: 'Folded assembly', icon: Box },
  { id: 'compartment', label: 'Inserts', hint: 'Paper and foam dividers', icon: LayoutGrid },
  { id: 'spec', label: 'Spec', hint: 'Bill of materials and project', icon: ClipboardList },
];

export function BottomWorkspaceMenu({ activeView, onSelectView, position = 'bottom-center' }: BottomWorkspaceMenuProps) {
  const rail = position === 'left-rail' || position === 'right-rail';
  return (
    <div className={`workspace-nav-wrap ${position}`}>
      <nav aria-label="Workbench navigation" className={`workspace-nav ${rail ? 'workspace-nav-rail' : ''}`}>
        {items.map(({ id, label, hint, icon: Icon }) => (
          <button key={id} type="button" onClick={() => onSelectView(id)}
            title={hint} aria-label={`${label} workbench (${hint})`}
            aria-current={activeView === id ? 'page' : undefined}>
            <Icon className="workspace-nav-icon" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
