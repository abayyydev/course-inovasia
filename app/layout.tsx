import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "@/app/globals.css";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { InspectLockGuard } from "@/components/security/InspectLockGuard";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Inovasia Digital Academy",
  description: "Platform pembelajaran digital",
  icons: {
    icon: "/icon-inovasia2.png", 
    shortcut: "/icon-inovasia2.png",
    apple: "/icon-inovasia2.png",
  },
};

const getGitBranch = (): string => {
  if (process.env.NEXT_PUBLIC_GIT_BRANCH) return process.env.NEXT_PUBLIC_GIT_BRANCH;
  if (process.env.VERCEL_GIT_COMMIT_REF) return process.env.VERCEL_GIT_COMMIT_REF;
  try {
    return require("child_process").execSync("git rev-parse --abbrev-ref HEAD").toString().trim();
  } catch (_) {
    return "";
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const currentBranch = getGitBranch();

  return (
    <html lang="id" className={`${manrope.variable} font-sans`} suppressHydrationWarning>
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=block"
          rel="stylesheet"
        />
        {/* Anti-Inspect & Early Console Lockdown Script (Hanya aktif di Production / branch main) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var h = (window.location.hostname || '').toLowerCase();
                  var isLocal = h === 'localhost' || h === '127.0.0.1' || h === '0.0.0.0' || h.endsWith('.local') || h.indexOf('192.168.') === 0 || h.indexOf('10.') === 0 || h.indexOf('172.') === 0;
                  var isDevDomain = h === 'course-inovasia.vercel.app' || h.endsWith('.vercel.app');
                  var branch = "${currentBranch}";

                  // Jika versi master, local, atau dev (course-inovasia.vercel.app): JANGAN LOCK, TAMPILKAN CONSOLE
                  if (isLocal || isDevDomain || branch === 'master') {
                    return;
                  }

                  // Production (main): Kunci inspect & bungkam console
                  document.documentElement.classList.add('inspect-locked');
                  var noop = function() {};
                  var methods = ['log', 'debug', 'info', 'warn', 'error', 'table', 'trace', 'dir', 'dirxml', 'group', 'groupCollapsed', 'groupEnd', 'time', 'timeLog', 'timeEnd', 'count', 'countReset', 'assert', 'profile', 'profileEnd', 'clear'];
                  for (var i = 0; i < methods.length; i++) {
                    try {
                      Object.defineProperty(window.console, methods[i], { value: noop, writable: false, configurable: false });
                    } catch (_) {
                      if (window.console) window.console[methods[i]] = noop;
                    }
                  }
                  document.addEventListener('contextmenu', function(e) { e.preventDefault(); return false; }, { capture: true });
                  document.addEventListener('keydown', function(e) {
                    var isCtrl = e.ctrlKey || e.metaKey;
                    var isShift = e.shiftKey || e.altKey;
                    var k = (e.key || '').toLowerCase();
                    if (e.keyCode === 123 || e.key === 'F12') { e.preventDefault(); return false; }
                    if (isCtrl && isShift && (k === 'i' || k === 'j' || k === 'c' || k === 'k' || k === 'e' || k === 'p')) { e.preventDefault(); return false; }
                    if (isCtrl && (k === 'u' || k === 's')) { e.preventDefault(); return false; }
                  }, { capture: true });
                } catch (_) {}
              })();
            `,
          }}
        />
      </head>
      <body 
        className="bg-white dark:bg-[#0f111a] text-slate-900 dark:text-white antialiased"
        suppressHydrationWarning
      >
        <InspectLockGuard />
        <ToastProvider>
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
