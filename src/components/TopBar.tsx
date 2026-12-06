import { Cloud } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppSection } from '../types/study';
import { isPagesDemo } from '../utils/deployment';

interface TopBarProps {
  activeSection: AppSection;
  isInWorkspace: boolean;
  driveUser: User | null;
  hasDriveToken: boolean;
  onNavigateSection: (section: AppSection) => void;
  onOpenDriveModal: () => void;
  onOpenUpload: () => void;
}

export function TopBar({
  activeSection,
  isInWorkspace,
  driveUser,
  hasDriveToken,
  onNavigateSection,
  onOpenDriveModal,
  onOpenUpload,
}: TopBarProps) {
  const navItems: Array<{ label: string; isActive: boolean; onClick: () => void }> = [
    {
      label: 'Dnes',
      isActive: !isInWorkspace && activeSection === 'today',
      onClick: () => onNavigateSection('today'),
    },
    {
      label: 'Celky',
      isActive: !isInWorkspace && activeSection === 'units',
      onClick: () => onNavigateSection('units'),
    },
    {
      label: 'Zošity',
      isActive: isInWorkspace || activeSection === 'packs',
      onClick: () => onNavigateSection('packs'),
    },
    {
      label: 'Ťaháky',
      isActive: !isInWorkspace && activeSection === 'cheatsheets',
      onClick: () => onNavigateSection('cheatsheets'),
    },
    {
      label: 'AI Učiteľ',
      isActive: !isInWorkspace && activeSection === 'teacher',
      onClick: () => onNavigateSection('teacher'),
    },
  ];

  const profileEnabled = import.meta.env.VITE_PRIVATE_PROFILE_ENABLED === 'true';
  const inProfile = profileEnabled && !isInWorkspace && activeSection === 'profile';
  if (profileEnabled) {
    navItems.push({ label: 'Súkromný profil', isActive: inProfile, onClick: () => onNavigateSection('profile') });
  }

  const isConnected = Boolean(driveUser && hasDriveToken);

  return (
    <header className="bg-[#2B2723] text-[#F8F5EC] border-b-4 border-[#5FA832]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Minecraft grass-block mark + wordmark */}
        <button
          type="button"
          onClick={() => onNavigateSection('today')}
          className="inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-wide text-[#F8F5EC] hover:text-[#9BE869] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7CE043] cursor-pointer"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 16 16"
            aria-hidden="true"
            className="shrink-0"
            shapeRendering="crispEdges"
          >
            <rect width="16" height="16" fill="#231F1B" />
            <rect x="1" y="1" width="14" height="5" fill="#63B334" />
            <rect x="1" y="5" width="3" height="2" fill="#4E9A28" />
            <rect x="7" y="5" width="4" height="2" fill="#4E9A28" />
            <rect x="13" y="5" width="2" height="2" fill="#4E9A28" />
            <rect x="1" y="6" width="14" height="9" fill="#8B5A2B" />
            <rect x="4" y="6" width="3" height="2" fill="#63B334" />
            <rect x="11" y="6" width="2" height="2" fill="#4E9A28" />
            <rect x="3" y="9" width="3" height="3" fill="#734822" />
            <rect x="9" y="10" width="4" height="3" fill="#6B421E" />
          </svg>
          <span>Študovňa</span>
        </button>

        {/* Zone 2: 4 clean single-line text navigation links */}
        <nav
          aria-label="Hlavná navigácia"
          className={`hidden ${profileEnabled ? 'xl:flex' : 'md:flex'} items-center gap-7 text-sm font-semibold`}
        >
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              aria-current={item.isActive ? 'page' : undefined}
              className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7CE043] ${
                item.isActive
                  ? 'border-[#7CE043] text-white'
                  : 'border-transparent text-[#D6D0C4] hover:text-white hover:border-[#8B8275]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Google Drive memory + Primary CTA */}
        {inProfile ? (
          <span className="text-xs sm:text-sm font-semibold">Súkromná časť</span>
        ) : isPagesDemo ? (
          <span className="text-xs sm:text-sm font-semibold">Verejná ukážka</span>
        ) : <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenDriveModal}
            aria-label="Google Disk — ukladanie a prihlásenie"
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold border-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isConnected
                ? 'bg-[#1E3B16] text-[#B7F294] border-[#5FA832] hover:bg-[#264B1B]'
                : 'bg-[#3C3630] text-[#F8F5EC] border-[#665D52] hover:bg-[#4B443D]'
            }`}
          >
            <Cloud className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isConnected ? 'Disk pripojený' : 'Google Disk'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenUpload}
            className="mc-btn-emerald px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7CE043]"
          >
            Nafotiť zošit
          </button>
        </div>}
      </div>

      {/* Compact mobile navigation row */}
      <nav
        aria-label="Mobilná navigácia"
        className={`flex ${profileEnabled ? 'xl:hidden flex-wrap gap-x-5 gap-y-1' : 'md:hidden gap-5 overflow-x-auto'} items-center px-4 pb-3 text-sm font-semibold border-t border-[#433D36] pt-2`}
      >
        {navItems.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.onClick}
            aria-current={item.isActive ? 'page' : undefined}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              item.isActive
                ? 'border-[#7CE043] text-white'
                : 'border-transparent text-[#D6D0C4]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </header>
  );
}
