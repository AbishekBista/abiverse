import { Plus } from 'lucide-react';

export type NavSection = 'all' | 'game' | 'book' | 'insights';

interface TopBarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  isSignedIn: boolean;
  onPrimaryAction: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: 'all', label: 'Library' },
  { id: 'game', label: 'Games' },
  { id: 'book', label: 'Books' },
  { id: 'insights', label: 'Insights' },
];

export function TopBar({
  activeSection,
  onSelectSection,
  isSignedIn,
  onPrimaryAction,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#F8F9FA]/95 dark:bg-[#0B0F17]/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onSelectSection('all')}
          className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-sm"
        >
          Shelfmark
        </button>

        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-sm ${
                  isActive
                    ? 'text-slate-900 dark:text-slate-100'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-[#1D4ED8] dark:bg-[#3B82F6]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1D4ED8]"
          >
            {isSignedIn ? (
              <>
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Log Entry</span>
              </>
            ) : (
              <span>Sign In</span>
            )}
          </button>
        </div>
      </div>

      {isSignedIn && (
        <nav
          className="md:hidden border-t border-slate-200 dark:border-slate-800 px-4 flex items-center gap-6 overflow-x-auto"
          aria-label="Mobile navigation"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`py-2.5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  isActive
                    ? 'border-[#1D4ED8] text-slate-900 dark:text-slate-100'
                    : 'border-transparent text-slate-500 dark:text-slate-400'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
