// Applies a saved light/dark choice before the first paint, so it doesn't
// flash (MWG dark-mode-toggle). A classic, non-deferred script on purpose,
// and a file rather than inline so the CSP can stay 'self'-only. The toggle
// itself lives in src/ui/theme.ts.
try {
  var theme = localStorage.getItem("chessms:theme");
  if (theme === "light" || theme === "dark") {
    document.querySelector('meta[name="color-scheme"]').content = theme;
  }
} catch (e) {
  // No storage: follow the system.
}
