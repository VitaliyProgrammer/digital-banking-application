/*
 * Runs before the page is painted, so a dark theme never flashes white on a reload.
 * The same key and values as in src/shared/theme/theme.ts, which takes over once the application starts.
 */
(function () {
  var theme = null;
  try {
    theme = localStorage.getItem('taborovets.theme');
  } catch {
    // Blocked storage: the light theme.
  }
  var dark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
})();
