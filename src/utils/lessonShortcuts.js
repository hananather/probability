// Controls own their arrow keys, including when focus is inside a composite widget.
const interactive = [
  'input', 'textarea', 'select', 'button', 'a', 'summary', 'details',
  '[contenteditable]:not([contenteditable="false"])',
  '[role="button"]', '[role="tab"]', '[role="checkbox"]', '[role="radio"]',
  '[role="switch"]', '[role="link"]', '[role="menuitem"]', '[role="slider"]',
  '[role="textbox"]', '[role="combobox"]', '[role="dialog"]', 'dialog',
].join(',');

export function canUseLessonShortcut(event) {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey ||
      event.metaKey || event.shiftKey) return false;
  const target = event.target;
  return !(target instanceof Element &&
    (target.matches('[tabindex]:not([tabindex="-1"])') || target.closest(interactive)));
}
