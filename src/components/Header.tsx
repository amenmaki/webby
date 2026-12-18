import type { User } from 'firebase/auth';

interface HeaderProps {
  user: User | null;
  authReady: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenUpload: () => void;
}

export function Header({
  user,
  authReady,
  onSignIn,
  onSignOut,
  onOpenUpload,
}: HeaderProps) {
  const firstName = user?.displayName?.split(' ')[0] || 'Account';

  return (
    <header className="sticky top-0 z-30 bg-[#F7F7F5]/95 backdrop-blur-sm border-b border-black/10">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="font-display text-xl font-bold tracking-tight text-[#111315] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8]"
        >
          HACKERS
        </a>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4B5563]"
        >
          <a
            href="#store"
            className="hover:text-[#111315] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Store
          </a>
          <a
            href="#categories"
            className="hover:text-[#111315] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Categories
          </a>
          <button
            type="button"
            onClick={onOpenUpload}
            className="hover:text-[#111315] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Upload App
          </button>
          <a
            href="#vault"
            className="hover:text-[#111315] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            My Vault
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          {!authReady ? (
            <span className="px-4 py-2 text-xs font-medium text-[#6B7280] whitespace-nowrap shrink-0">
              Loading
            </span>
          ) : user ? (
            <button
              type="button"
              onClick={onSignOut}
              title={`Signed in as ${user.email || firstName}. Click to sign out.`}
              className="px-4 py-2 text-xs font-semibold text-[#111315] bg-white border border-black/15 rounded-md hover:bg-[#EFEFEA] transition-colors whitespace-nowrap shrink-0 max-w-[170px] truncate cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
            >
              Sign Out · {firstName}
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
