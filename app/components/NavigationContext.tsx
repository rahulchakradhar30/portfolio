"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
  Suspense,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

interface NavStackEntry {
  path: string; // pathname + search (no drifting #hash)
  scrollY: number;
}

interface NavigationContextType {
  goBack: (fallbackUrl?: string) => void;
  canGoBack: boolean;
}

const NavigationContext = createContext<NavigationContextType>({
  goBack: () => {},
  canGoBack: false,
});

const STACK_KEY = "portfolio_nav_stack_v1";
const RESTORE_FLAG_KEY = "portfolio_restore_pending_v1";
const scrollKey = (path: string) => `portfolio_scroll_v1_${path}`;

function readStack(): NavStackEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = sessionStorage.getItem(STACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStack(stack: NavStackEntry[]) {
  if (typeof window === "undefined") return;
  try {
    // Cap stack cleanly so sessionStorage never grows unbounded
    sessionStorage.setItem(STACK_KEY, JSON.stringify(stack.slice(-30)));
  } catch {
    // ignore storage errors
  }
}

function readSavedScroll(path: string): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(scrollKey(path));
    if (raw === null) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? n : null;
  } catch {
    return null;
  }
}

function writeSavedScroll(path: string, y: number) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(scrollKey(path), String(Math.max(0, Math.round(y))));
  } catch {
    // ignore storage errors
  }
}

function SearchParamsTracker({
  onChange,
}: {
  onChange: (search: string) => void;
}) {
  const searchParams = useSearchParams();
  const searchStr = searchParams ? searchParams.toString() : "";
  useEffect(() => {
    onChange(searchStr);
  }, [searchStr, onChange]);
  return null;
}

export function NavigationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const [searchStr, setSearchStr] = useState("");
  const [canGoBack, setCanGoBack] = useState(false);

  const currentPath = searchStr ? `${pathname}?${searchStr}` : pathname;
  const lastPathRef = useRef<string>(currentPath);
  const lastScrollYRef = useRef<number>(0);
  const isBackNavRef = useRef<boolean>(false);
  const isRestoringRef = useRef<boolean>(false);
  const restoreTimersRef = useRef<number[]>([]);

  const handleSearchChange = useCallback((search: string) => {
    setSearchStr(search);
  }, []);

  const clearRestoreTimers = () => {
    restoreTimersRef.current.forEach((id) => window.clearTimeout(id));
    restoreTimersRef.current = [];
  };

  // Restore exact saved scroll position instantaneously (with retries for async sections)
  const restoreScrollForPath = useCallback((path: string, explicitY?: number | null) => {
    if (typeof window === "undefined") return;
    clearRestoreTimers();

    const savedY =
      typeof explicitY === "number" && explicitY >= 0
        ? explicitY
        : readSavedScroll(path);

    if (savedY === null) return;

    isRestoringRef.current = true;
    const apply = () => {
      window.scrollTo({ top: savedY, behavior: "auto" });
      lastScrollYRef.current = savedY;
    };

    // Immediate + staggered retries so late-loading projects/skills/certs don't clamp scroll short
    apply();
    restoreTimersRef.current.push(
      window.setTimeout(apply, 60),
      window.setTimeout(apply, 180),
      window.setTimeout(apply, 360),
      window.setTimeout(apply, 600),
      window.setTimeout(() => {
        isRestoringRef.current = false;
      }, 850)
    );
  }, []);

  // Track internal navigation stack cleanly without hash pollution
  useEffect(() => {
    if (typeof window === "undefined") return;

    const prevPath = lastPathRef.current;
    const stack = readStack();

    if (isBackNavRef.current) {
      // We intentionally triggered goBack() — restore exact saved scroll
      isBackNavRef.current = false;
      let pendingY: number | null = null;
      try {
        const rawPending = sessionStorage.getItem(RESTORE_FLAG_KEY);
        if (rawPending) {
          const parsed = JSON.parse(rawPending);
          if (parsed && parsed.path === currentPath && typeof parsed.scrollY === "number") {
            pendingY = parsed.scrollY;
          }
          sessionStorage.removeItem(RESTORE_FLAG_KEY);
        }
      } catch {
        // ignore
      }
      restoreScrollForPath(currentPath, pendingY);
    } else if (stack.length === 0) {
      stack.push({ path: currentPath, scrollY: window.scrollY || 0 });
      writeStack(stack);
    } else if (prevPath !== currentPath) {
      // Save the page we are leaving using its last real scrollY (never clobbered by route reset to 0)
      const exitingScroll = Math.max(0, lastScrollYRef.current || 0);
      writeSavedScroll(prevPath, exitingScroll);
      const top = stack[stack.length - 1];
      if (top && top.path === prevPath) {
        top.scrollY = exitingScroll;
      }

      if (stack[stack.length - 1]?.path !== currentPath) {
        stack.push({ path: currentPath, scrollY: 0 });
      }
      writeStack(stack);

      // Fresh forward navigation: only jump to anchor if URL explicitly has one
      const hash = window.location.hash.replace(/^#/, "");
      if (hash) {
        isRestoringRef.current = true;
        window.setTimeout(() => {
          const target = document.getElementById(hash);
          if (target) {
            target.scrollIntoView({ behavior: "auto", block: "start" });
          }
          window.setTimeout(() => {
            isRestoringRef.current = false;
          }, 500);
        }, 80);
      } else {
        lastScrollYRef.current = 0;
        window.scrollTo({ top: 0, behavior: "auto" });
      }
    }

    lastPathRef.current = currentPath;
    const nextCanGoBack =
      stack.length > 1 ||
      !!(document.referrer && document.referrer.includes(window.location.host));
    queueMicrotask(() => setCanGoBack(nextCanGoBack));
  }, [currentPath, restoreScrollForPath]);

  // Save real scroll positions continuously while user actively scrolls
  useEffect(() => {
    if (typeof window === "undefined") return;

    let saveTimer: ReturnType<typeof setTimeout> | null = null;
    const onScroll = () => {
      if (isRestoringRef.current) return;
      const y = window.scrollY || 0;
      lastScrollYRef.current = y;

      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        if (isRestoringRef.current) return;
        writeSavedScroll(currentPath, y);
        const stack = readStack();
        const top = stack[stack.length - 1];
        if (top && top.path === currentPath) {
          top.scrollY = y;
          writeStack(stack);
        }
      }, 80);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (saveTimer) clearTimeout(saveTimer);
    };
  }, [currentPath]);

  // Restore scroll cleanly on native browser Back / Forward (popstate)
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handlePopState = () => {
      const nextPath = window.location.search
        ? `${window.location.pathname}${window.location.search}`
        : window.location.pathname;
      isBackNavRef.current = true;
      restoreScrollForPath(nextPath);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [restoreScrollForPath]);

  // Keep homepage URL hash in sync ONLY during real user scrolling (never during restore)
  useEffect(() => {
    if (pathname !== "/" || typeof window === "undefined") return;

    const sections = [
      "home",
      "about",
      "roadmap",
      "radar",
      "experience",
      "skills",
      "projects",
      "certifications",
      "contact",
    ];
    const sectionElements = sections
      .map((id) => document.getElementById(id))
      .filter(Boolean) as HTMLElement[];

    if (sectionElements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (isRestoringRef.current) return;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.35) {
            const newHash = `#${entry.target.id}`;
            if (window.location.hash !== newHash) {
              window.history.replaceState(
                window.history.state,
                "",
                `${window.location.pathname}${window.location.search}${newHash}`
              );
            }
            break;
          }
        }
      },
      { threshold: [0.35] }
    );

    sectionElements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [pathname]);

  useEffect(() => {
    return () => clearRestoreTimers();
  }, []);

  const goBack = useCallback(
    (fallbackUrl = "/") => {
      if (typeof window === "undefined") return;

      const stack = readStack();

      // Remove current page entry from top of stack
      while (stack.length > 0 && stack[stack.length - 1].path === currentPath) {
        stack.pop();
      }

      if (stack.length > 0) {
        const previous = stack[stack.length - 1];
        const savedY =
          typeof previous.scrollY === "number" && previous.scrollY > 0
            ? previous.scrollY
            : readSavedScroll(previous.path) ?? 0;

        writeStack(stack);
        writeSavedScroll(previous.path, savedY);
        try {
          sessionStorage.setItem(
            RESTORE_FLAG_KEY,
            JSON.stringify({ path: previous.path, scrollY: savedY })
          );
        } catch {
          // ignore
        }

        isBackNavRef.current = true;
        isRestoringRef.current = true;
        router.push(previous.path, { scroll: false });
        return;
      }

      // Clean fallback if user landed directly on a detail page (no internal stack)
      const fallbackScroll = readSavedScroll(fallbackUrl) ?? 0;
      try {
        sessionStorage.setItem(
          RESTORE_FLAG_KEY,
          JSON.stringify({ path: fallbackUrl, scrollY: fallbackScroll })
        );
      } catch {
        // ignore
      }
      isBackNavRef.current = true;
      isRestoringRef.current = true;
      router.push(fallbackUrl, { scroll: false });
    },
    [currentPath, router]
  );

  return (
    <NavigationContext.Provider value={{ goBack, canGoBack }}>
      <Suspense fallback={null}>
        <SearchParamsTracker onChange={handleSearchChange} />
      </Suspense>
      {children}
    </NavigationContext.Provider>
  );
}

export function useBackNavigation() {
  return useContext(NavigationContext);
}

export interface BackButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  fallback?: string;
  children?: React.ReactNode;
}

export function BackButton({
  fallback = "/",
  children,
  onClick,
  ...props
}: BackButtonProps) {
  const { goBack } = useBackNavigation();

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (onClick) onClick(e);
    if (!e.defaultPrevented) {
      e.preventDefault();
      goBack(fallback);
    }
  };

  return (
    <button type="button" onClick={handleClick} {...props}>
      {children}
    </button>
  );
}
