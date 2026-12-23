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
  var known = ['light', 'dark', 'sunrise', 'lavender', 'sunflower', 'sakura', 'matcha', 'reef'];
  document.documentElement.dataset.theme = known.indexOf(theme) >= 0 ? theme : 'light';
})();
