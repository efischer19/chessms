/**
 * The light/dark toggle. "system" (nothing stored) follows the device; the
 * toggle switches to the opposite of what's on screen, and if that matches
 * the device it goes back to following it, so day/night switching still works.
 * Stored in localStorage under `chessms:theme` (never rename it).
 */
export type Theme = "system" | "light" | "dark";

const KEY = "chessms:theme";
const systemDark = matchMedia("(prefers-color-scheme: dark)");

export function readTheme(): Theme {
  try {
    const value = localStorage.getItem(KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

function saveTheme(theme: Theme): void {
  try {
    if (theme === "system") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, theme);
  } catch {
    // No storage: the choice lasts for this page only.
  }
}

export function applyTheme(theme: Theme): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) meta.content = theme === "system" ? "light dark" : theme;
}

export function toggledTheme(current: Theme): Theme {
  const renderedDark = current === "dark" || (current === "system" && systemDark.matches);
  const target = renderedDark ? "light" : "dark";
  return target === (systemDark.matches ? "dark" : "light") ? "system" : target;
}

export function bindThemeToggle(button: HTMLButtonElement): void {
  let theme = readTheme();
  applyTheme(theme);
  button.addEventListener("click", () => {
    theme = toggledTheme(theme);
    applyTheme(theme);
    saveTheme(theme);
  });
}
