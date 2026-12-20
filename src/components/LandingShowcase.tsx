import { ArrowRight } from 'lucide-react';
import { CURATED_COVERS } from '../data/curatedCovers';

interface LandingShowcaseProps {
  onSignIn: () => void;
  signingIn: boolean;
  authError: string | null;
}

const CAPABILITIES = [
  {
    index: '01.',
    title: 'Unified Catalog',
    description:
      'Keep every PC, console, and handheld game alongside hardcover, Kindle, and audio books in one searchable archive.',
  },
  {
    index: '02.',
    title: 'Hours & Pages Tracked',
    description:
      'Monitor active playthroughs and reading progress with clean tabular counters and completion targets.',
  },
  {
    index: '03.',
    title: 'Session Journals',
    description:
      'Record play sessions, chapter milestones, and personal reflections as you move through each title.',
  },
  {
    index: '04.',
    title: 'Annual Goals',
    description:
      'Set yearly targets for finished games and books and review genre and rating patterns at a glance.',
  },
];

export function LandingShowcase({
  onSignIn,
  signingIn,
  authError,
}: LandingShowcaseProps) {
  return (
    <main className="max-w-[1360px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between py-2">
          <div>
            <p className="text-sm font-medium text-[#1D4ED8] dark:text-[#60A5FA] mb-4">
              Personal Media Archive
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold tracking-tight text-slate-900 dark:text-slate-100 leading-[1.08] [text-wrap:balance] mb-6">
              Every world played, every chapter kept.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl mb-8">
              Shelfmark brings your video games and reading shelf into a single, distraction-free
              ledger. Log sessions, rate favorites, trim your backlog, and return to your library
              from any device.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onSignIn}
                disabled={signingIn}
                className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] text-white transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1D4ED8]"
              >
                <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="text-sm text-slate-500 dark:text-slate-400">
                Private cloud sync via Firestore
              </span>
            </div>

            {authError && (
              <p
                role="alert"
                className="text-sm text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-lg px-4 py-2.5 max-w-xl"
              >
                {authError}
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="grid grid-cols-3 gap-3 sm:gap-4 h-full">
            {CURATED_COVERS.map((cover) => (
              <div
                key={cover.id}
                className="aspect-[3/4] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
              >
                <img
                  src={cover.url}
                  alt={cover.label}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        aria-label="Core capabilities"
        className="mt-16 pt-10 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8"
      >
        {CAPABILITIES.map((cap) => (
          <div key={cap.index}>
            <p className="font-mono-tabular text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] mb-2">
              {cap.index}
            </p>
            <h2 className="font-sans text-base font-semibold text-slate-900 dark:text-slate-100 mb-2">
              {cap.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {cap.description}
            </p>
          </div>
        ))}
      </section>
    </main>
  );
}
