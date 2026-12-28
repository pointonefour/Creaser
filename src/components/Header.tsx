import {
  ArrowRight,
  Download,
  Save,
  Search,
  Settings,
} from 'lucide-react';
import { PROJECT_LOGO_URL } from '../engine/projectFile';

export type WorkspaceView =
  | 'home'
  | 'dieline'
  | 'wrap'
  | 'compartment'
  | 'assembly3d'
  | 'spec'
  | 'presets';

interface HeaderProps {
  projectName?: string;
  hasActiveProject?: boolean;
  isHome: boolean;
  isPhone?: boolean;
  onGoHome: () => void;
  onResumeProject?: () => void;
  onRenameProject?: (nextName: string) => void;
  onSaveProject?: () => void;
  onOpenSaveAs?: () => void;
  onOpenCommand: () => void;
  onOpenExport: () => void;
  onOpenSettings: () => void;
}

export function Header({
  projectName = '',
  hasActiveProject = false,
  isHome,
  isPhone = false,
  onGoHome,
  onResumeProject,
  onRenameProject,
  onSaveProject,
  onOpenSaveAs,
  onOpenCommand,
  onOpenExport,
  onOpenSettings,
}: HeaderProps) {
  const showStageNav = !isHome;

  return (
    <div className="shrink-0 z-40 px-2 pt-2 sm:px-2.5 sm:pt-2">
      <header
        data-silhouette-region="nav"
        className="h-12 px-3 sm:px-5 bg-transparent flex items-center justify-between gap-2 sm:gap-4"
      >
        {/* Zone 1: FormaCAD Logo + Inline Editable Project Name */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em] text-[#252019] dark:text-white whitespace-nowrap shrink-0 cursor-pointer hover:text-[#5d4d38] dark:hover:text-[#cfa268] transition-colors rounded-sm"
          >
            <img
              src={PROJECT_LOGO_URL}
              alt="FormaCAD"
              className="w-7 h-7 rounded-md object-cover border border-[#d6ccb8] dark:border-[#3c414b] shadow-2xs shrink-0"
            />
            <span className={showStageNav ? 'hidden sm:inline' : ''}>FormaCAD</span>
          </button>

          {showStageNav && onRenameProject && (
            <div className="flex items-center min-w-0 pl-2 sm:pl-3 border-l border-[#d6ccb8] dark:border-[#2d3138]">
              <input
                type="text"
                value={projectName}
                onChange={(e) => onRenameProject(e.target.value)}
                placeholder="Untitled Box"
                aria-label="Project name"
                title="Rename project (syncs saved .json and export file names)"
                className="w-20 min-[390px]:w-28 sm:w-44 md:w-48 h-7 px-2 text-xs sm:text-[13px] font-semibold text-[#252019] dark:text-white bg-transparent hover:bg-[#faf7f0]/75 dark:hover:bg-[#1f2226]/80 focus:bg-[#fdfbf7] dark:focus:bg-[#1f2226] border border-transparent hover:border-[#cfc4ae] dark:hover:border-[#3c414b] focus:border-[#5d4d38] dark:focus:border-[#cfa268] rounded-md truncate focus:outline-none transition-colors"
              />
            </div>
          )}
        </div>

        {/* Zone 2: Intent trigger only */}
        <nav
          aria-label="Command and intent"
          className="hidden md:flex items-center text-[13px] font-medium text-[#544c40] dark:text-[#ece9e2]"
        >
          {showStageNav && (
            <button
              type="button"
              onClick={onOpenCommand}
              aria-label="Open command and intent bar"
              className="inline-flex items-center gap-1.5 text-[#736858] dark:text-[#d8d4cc] hover:text-[#252019] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Intent</span>
              <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#ebe4d5] dark:bg-[#25292f] text-[#544c40] dark:text-[#ece9e2] border border-[#d6ccb8]/70 dark:border-[#3c414b]">
                ⌘K
              </kbd>
            </button>
          )}
        </nav>

        {/* Zone 3: Settings Menu + Workspace Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">

          <button
            type="button"
            onClick={onOpenSettings}
            title="Application Settings (Dark Mode, Graphics, Undo, Cache & Files)"
            aria-label="Application Settings"
            className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[#d6ccb8] dark:border-[#2d3138] bg-[#faf7f0]/80 dark:bg-[#1f2226]/85 hover:bg-[#f0eadc] dark:hover:bg-[#2a2e35] text-xs font-medium text-[#252019] dark:text-white cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <Settings className="w-3.5 h-3.5 text-[#5d4d38] dark:text-[#cfa268]" aria-hidden="true" />
            <span className={isHome ? 'inline' : 'hidden lg:inline'}>Settings</span>
          </button>

          {!isHome ? (
            <>
              <button
                type="button"
                onClick={onOpenCommand}
                aria-label="Open command and intent bar"
                className="md:hidden h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#544c40] dark:text-[#ece9e2] bg-[#ebe4d5]/80 dark:bg-[#25292f] hover:bg-[#ebe4d5] dark:hover:bg-[#2f343b] border border-[#d6ccb8] dark:border-[#3c414b] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden xs:inline">Intent</span>
              </button>
              {onSaveProject && (
                <button
                  type="button"
                  onClick={onOpenSaveAs ?? onSaveProject}
                  title="Save project config (.json)"
                  aria-label="Save project config"
                  className="h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#252019] dark:text-white bg-[#faf7f0]/85 dark:bg-[#1f2226] hover:bg-[#f0eadc] dark:hover:bg-[#2a2e35] border border-[#d6ccb8] dark:border-[#2d3138] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5 text-[#5d4d38] dark:text-[#cfa268]" aria-hidden="true" />
                  <span className="hidden sm:inline">Save</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenExport}
                className="h-8 inline-flex items-center gap-1.5 px-3 sm:px-3.5 text-xs font-semibold text-[#fdfbf7] dark:text-[#111214] bg-[#5d4d38] dark:bg-[#b5894f] hover:bg-[#493c2b] dark:hover:bg-[#c89b5e] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export</span>
              </button>
            </>
          ) : hasActiveProject && onResumeProject ? (
            <button
              type="button"
              onClick={onResumeProject}
              className="h-8 inline-flex items-center gap-1.5 px-3 sm:px-3.5 text-xs font-semibold text-[#fdfbf7] dark:text-[#111214] bg-[#5d4d38] dark:bg-[#b5894f] hover:bg-[#493c2b] dark:hover:bg-[#c89b5e] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{isPhone ? 'Resume' : 'Resume project'}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ) : (
            <span className="text-xs text-[#736858] dark:text-[#d8d4cc] whitespace-nowrap shrink-0 hidden sm:inline">
              SVG · DXF · PDF
            </span>
          )}
        </div>
      </header>
    </div>
  );
}
