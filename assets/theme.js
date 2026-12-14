// Applies the saved theme. This is a classic script in <head> because a
// module runs after the first paint, and the wrong theme would show first.
{
  const saved = localStorage.getItem('theme');
  if (saved === 'light' || saved === 'dark') document.documentElement.dataset.theme = saved;
}
