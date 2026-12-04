const target = document.querySelector('meta[name="ww-entry-target"]')?.content;
if (target && target.startsWith('#/')) {
  location.replace('/' + target);
}
