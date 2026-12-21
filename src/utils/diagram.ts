import type { KeyboardEvent } from 'react';

// Give interactive SVG groups the same activation keys as HTML buttons.
export function handleDiagramKey(event: KeyboardEvent<SVGGElement>) {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  if (!event.repeat) event.currentTarget.dispatchEvent(new MouseEvent('click', { bubbles: true }));
}
