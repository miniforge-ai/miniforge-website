// The theme button. Its label names the theme it switches to. The choice
// is saved under the key that theme.js reads.
const page = document.documentElement;
const button = document.querySelector('[data-action="toggle-theme"]');
const systemPrefersLight = matchMedia('(prefers-color-scheme: light)');

function otherTheme() {
  const current = page.dataset.theme || (systemPrefersLight.matches ? 'light' : 'dark');
  return current === 'light' ? 'dark' : 'light';
}

function showLabel() {
  button.textContent = button.dataset[otherTheme()];
}

button.addEventListener('click', () => {
  const theme = otherTheme();
  page.dataset.theme = theme;
  showLabel();
  localStorage.setItem('theme', theme);
});
showLabel();
