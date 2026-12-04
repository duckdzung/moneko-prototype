import type { KeyboardEvent } from 'react';

const selector = 'button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),a[href],[tabindex]';
export function dialogTabStops(panel: HTMLElement) {
  return Array.from(panel.querySelectorAll<HTMLElement>(selector))
    .filter(node => node.tabIndex >= 0 && !node.matches(':disabled') && !node.closest('[inert],[hidden]') && node.getClientRects().length > 0 && getComputedStyle(node).visibility !== 'hidden');
}

export function trapDialogTab(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== 'Tab' || event.defaultPrevented) return;
  const nodes = dialogTabStops(event.currentTarget);
  if (!nodes.length) {
    event.preventDefault();
    return;
  }
  const first = nodes[0], last = nodes[nodes.length - 1];
  const inside = event.currentTarget.contains(document.activeElement);
  if (event.shiftKey && (document.activeElement === first || !inside)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (document.activeElement === last || !inside)) {
    event.preventDefault();
    first.focus();
  }
}

// Count only mounted shared surfaces; restores previous inline value even for nested surfaces
// and React StrictMode's setup/cleanup replay. No document keydown listener.
let locks = 0;
let previousOverflow = '';
export function lockModalBodyScroll() {
  if (locks++ === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--locks === 0) document.body.style.overflow = previousOverflow;
  };
}
