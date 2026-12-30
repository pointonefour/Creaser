import {
  ArrowRight,
  Search,
} from 'lucide-react';
import { CreaserLogo } from './CreaserLogo';
import { ActionIcon } from './ActionIcon';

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
    <div className={`creaser-header ${isHome ? "creaser-header-home" : ""}`}>
      <div className="creaser-header-bg" aria-hidden="true">
        <span className="header-blob header-blob-1" />
        <span className="header-blob header-blob-2" />
        <span className="header-blob header-blob-3" />
      </div>
      <header
        data-silhouette-region="nav"
        className="header-row"
      >
        {/* Zone 1: Creaser Logo + Inline Editable Project Name */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em] text-[#182139] dark:text-white whitespace-nowrap shrink-0 cursor-pointer hover:text-[#304bb6] dark:hover:text-[#a5b5ff] transition-colors rounded-sm"
          >
            <CreaserLogo className="w-7 h-7 shrink-0" />
            <span className={showStageNav ? 'hidden sm:inline' : ''}>Creaser</span>
          </button>

          {showStageNav && onRenameProject && (
            <div className="flex items-center min-w-0 pl-2 sm:pl-3 border-l border-[#cbd4e5] dark:border-[#303d56]">
              <input
                type="text"
                value={projectName}
                onChange={(e) => onRenameProject(e.target.value)}
                placeholder="Untitled Box"
                aria-label="Project name"
                title="Rename project (syncs saved .json and export file names)"
                className="w-20 min-[390px]:w-28 sm:w-44 md:w-48 h-7 px-2 text-xs sm:text-[13px] font-semibold text-[#182139] dark:text-white bg-transparent hover:bg-[#f5f7fc]/75 dark:hover:bg-[#202a40]/80 focus:bg-[#fbfcff] dark:focus:bg-[#202a40] border border-transparent hover:border-[#cfc4ae] dark:hover:border-[#40506d] focus:border-[#304bb6] dark:focus:border-[#a5b5ff] rounded-md truncate focus:outline-none transition-colors"
              />
            </div>
          )}
        </div>

        {/* Zone 2: Intent trigger only */}
        <nav
          aria-label="Command and intent"
          className="hidden md:flex items-center text-[13px] font-medium text-[#43516a] dark:text-[#e8eef9]"
        >
          {showStageNav && (
            <button
              type="button"
              onClick={onOpenCommand}
              aria-label="Open command and intent bar"
              className="inline-flex items-center gap-1.5 text-[#596982] dark:text-[#c4cee2] hover:text-[#182139] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Intent</span>
              <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#dce4f2] dark:bg-[#263149] text-[#43516a] dark:text-[#e8eef9] border border-[#cbd4e5]/70 dark:border-[#40506d]">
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
            className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[#cbd4e5] dark:border-[#303d56] bg-[#f5f7fc]/80 dark:bg-[#202a40]/85 hover:bg-[#dce4f5] dark:hover:bg-[#293650] text-xs font-medium text-[#182139] dark:text-white cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <ActionIcon kind="settings" className="w-3.5 h-3.5 text-[#304bb6] dark:text-[#a5b5ff]" aria-hidden="true" />
            <span className={isHome ? 'inline' : 'hidden lg:inline'}>Settings</span>
          </button>

          {!isHome ? (
            <>
              <button
                type="button"
                onClick={onOpenCommand}
                aria-label="Open command and intent bar"
                className="md:hidden h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#43516a] dark:text-[#e8eef9] bg-[#dce4f2]/80 dark:bg-[#263149] hover:bg-[#dce4f2] dark:hover:bg-[#2f343b] border border-[#cbd4e5] dark:border-[#40506d] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                  className="h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#182139] dark:text-white bg-[#f5f7fc]/85 dark:bg-[#202a40] hover:bg-[#dce4f5] dark:hover:bg-[#293650] border border-[#cbd4e5] dark:border-[#303d56] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ActionIcon kind="save" className="w-3.5 h-3.5 text-[#304bb6] dark:text-[#a5b5ff]" aria-hidden="true" />
                  <span className="hidden sm:inline">Save</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenExport}
                className="h-8 inline-flex items-center gap-1.5 px-3 sm:px-3.5 text-xs font-semibold text-[#fbfcff] dark:text-[#0e1424] bg-[#304bb6] dark:bg-[#7189ed] hover:bg-[#263b94] dark:hover:bg-[#8aa0ff] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ActionIcon kind="export" className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export</span>
              </button>
            </>
          ) : hasActiveProject && onResumeProject ? (
            <button
              type="button"
              onClick={onResumeProject}
              className="h-8 inline-flex items-center gap-1.5 px-3 sm:px-3.5 text-xs font-semibold text-[#fbfcff] dark:text-[#0e1424] bg-[#304bb6] dark:bg-[#7189ed] hover:bg-[#263b94] dark:hover:bg-[#8aa0ff] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{isPhone ? 'Resume' : 'Resume project'}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ) : (
            <span className="text-xs text-[#596982] dark:text-[#c4cee2] whitespace-nowrap shrink-0 hidden sm:inline">
              SVG · DXF · PDF
            </span>
          )}
        </div>
      </header>
    </div>
  );
}
