import { Moon, Sun } from "lucide-react";
import { cx } from "./primitives";

const LIGHT = "#fdfcf9";
const DARK = "#191b1a";

export const THEME_BOOT = `(function(){try{var t=localStorage.getItem("ledger-theme");var d=t==="dark";var e=document.documentElement;e.classList.toggle("dark",d);e.style.colorScheme=d?"dark":"light";var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",d?"${DARK}":"${LIGHT}");}catch(e){}})();`;

function paint(dark: boolean) {
  const root = document.documentElement;
  root.classList.add("theme-ready");
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
  try {localStorage.setItem("ledger-theme", dark ? "dark" : "light")} catch { /* Session only */ }
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? DARK : LIGHT);
}

export function ThemeToggle({ className }: { className?: string }) {
  return (
    <button
      type="button" data-tip="Switch theme"
      onClick={() => paint(!document.documentElement.classList.contains("dark"))}
      className={cx(
        "icon theme",
        className,
      )}
    >
      <Moon className="moon" strokeWidth={1.5} aria-hidden />
      <Sun className="sun" strokeWidth={1.5} aria-hidden />
      <span className="sr-only moon">Switch to dark</span>
      <span className="sr-only sun">Switch to light</span>
    </button>
  );
}
