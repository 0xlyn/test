import { useLocation } from "wouter";
import { cn } from "../lib/utils.js";

const NAV_LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/ambassadors", label: "Ambassadors" },
  { href: "/community", label: "Community" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-gray-100 sticky top-0 z-50 bg-white">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between h-16">
          <a href="/" className="flex items-center gap-3 group">
            <div
              className="w-7 h-7 rounded-md flex items-center justify-center"
              style={{ backgroundColor: "#7890FF" }}
            >
              <span className="text-white font-bold text-sm">N</span>
            </div>
            <span className="font-semibold text-gray-900 text-sm tracking-tight">
              Norton Neo
            </span>
          </a>

          <nav className="flex items-center gap-1">
            {NAV_LINKS.map((link) => {
              const active =
                link.href === "/"
                  ? location === "/"
                  : location.startsWith(link.href);
              return (
                <a
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "px-4 py-2 rounded-lg text-sm font-medium transition-colors",
                    active
                      ? "bg-[#E2E7FF] text-[#7890FF]"
                      : "text-gray-500 hover:text-gray-900 hover:bg-gray-50"
                  )}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          <a
            href="/admin"
            className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
          >
            Admin
          </a>
        </div>
      </header>

      <main>{children}</main>

      <footer className="border-t border-gray-100 mt-24 py-12">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between text-sm text-gray-400">
          <span>Norton Neo Ambassador Program</span>
          <a
            href="https://neobrowser.ai"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-gray-600 transition-colors"
          >
            neobrowser.ai
          </a>
        </div>
      </footer>
    </div>
  );
}
