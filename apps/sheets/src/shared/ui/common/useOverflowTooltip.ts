import { useEffect } from 'react';

import './OverflowTooltip.css';

const HOVER_DELAY = 350;
const HOLD_DELAY = 450;
const HOLD_SLOP = 10;
const EDGE = 8;

function isTruncated(element: HTMLElement) {
  const clippedWidth = element.scrollWidth > element.clientWidth;
  const clippedHeight = element.scrollHeight > element.clientHeight;
  if (!clippedWidth && !clippedHeight) return false;
  const style = getComputedStyle(element);
  // An expanded line-clamped region can still scroll, with the clamp value in its styles.
  return (clippedWidth && style.textOverflow === 'ellipsis')
    || (clippedHeight && style.overflowY === 'hidden' && Number(style.webkitLineClamp) > 0);
}

function truncatedTextAt(node: EventTarget | null) {
  for (let element = node instanceof Element ? node : null; element; element = element.parentElement) {
    if (element instanceof HTMLElement && isTruncated(element)) return element;
  }
  return null;
}

function placeTooltip(tooltip: HTMLElement, source: HTMLElement, touching: boolean) {
  const viewport = window.visualViewport;
  const left = (viewport?.offsetLeft ?? 0) + EDGE;
  const top = (viewport?.offsetTop ?? 0) + EDGE;
  const right = left + (viewport?.width ?? document.documentElement.clientWidth) - 2 * EDGE;
  const bottom = top + (viewport?.height ?? window.innerHeight) - 2 * EDGE;
  const anchor = source.getBoundingClientRect();
  const gap = touching ? EDGE : 0;
  const { style } = tooltip;
  style.maxWidth = `min(26rem, ${right - left}px)`;
  style.maxHeight = `${bottom - top}px`;
  const { width, height } = tooltip.getBoundingClientRect();
  const x = anchor.left + (anchor.width - width) / 2;
  const y = bottom - anchor.bottom < height + gap && anchor.top - top > bottom - anchor.bottom
    ? anchor.top - height - gap : anchor.bottom + gap;
  style.left = `${Math.max(left, Math.min(x, right - width))}px`;
  style.top = `${Math.max(top, Math.min(y, bottom - height))}px`;
}

/** One tooltip for text clipped by CSS, including inside scrollable panels and native dialogs. */
export default function useOverflowTooltip() {
  useEffect(() => {
    const tooltip = document.createElement('div');
    tooltip.className = 'overflow-tooltip';
    tooltip.setAttribute('popover', 'manual');
    // The source already exposes the full text to assistive technology.
    tooltip.setAttribute('aria-hidden', 'true');
    const listeners = new AbortController();
    const options = { capture: true, signal: listeners.signal };
    let source: HTMLElement | null = null;
    let press: { id: number; x: number; y: number } | null = null;
    let held: HTMLElement | null = null;
    let timer = 0;

    const dismiss = () => {
      window.clearTimeout(timer);
      source?.removeAttribute('data-overflow-press');
      source = null;
      press = null;
      tooltip.remove();
    };

    const show = () => {
      if (!source?.isConnected || !isTruncated(source)) { dismiss(); return; }
      tooltip.textContent = (source.getAttribute('title') || source.innerText).trim();
      if (!tooltip.textContent) { dismiss(); return; }
      (source.closest('dialog') ?? document.body).append(tooltip);
      tooltip.showPopover();
      placeTooltip(tooltip, source, Boolean(press));
      if (press) held = source;
    };

    const withinTooltip = (node: EventTarget | null) => node instanceof Node && tooltip.contains(node);
    const withinSource = (node: EventTarget | null) => node instanceof Node && source?.contains(node);
    const withinEither = (node: EventTarget | null) => withinSource(node) || withinTooltip(node);

    document.addEventListener('pointerover', (event) => {
      if (event.pointerType === 'touch' || press || withinEither(event.target)) return;
      dismiss();
      source = truncatedTextAt(event.target);
      if (source) timer = window.setTimeout(show, HOVER_DELAY);
    }, options);

    document.addEventListener('pointerout', (event) => {
      if (event.pointerType !== 'touch' && !press && withinEither(event.target) && !withinEither(event.relatedTarget)) dismiss();
    }, options);

    document.addEventListener('pointerdown', (event) => {
      held = null;
      if (withinTooltip(event.target)) return;
      dismiss();
      if (event.pointerType !== 'touch' || !event.isPrimary) return;
      source = truncatedTextAt(event.target);
      if (!source) return;
      press = { id: event.pointerId, x: event.clientX, y: event.clientY };
      source.setAttribute('data-overflow-press', '');
      timer = window.setTimeout(show, HOLD_DELAY);
    }, options);

    document.addEventListener('pointermove', (event) => {
      if (press?.id === event.pointerId && Math.hypot(event.clientX - press.x, event.clientY - press.y) > HOLD_SLOP) dismiss();
    }, options);

    const endPress = (event: PointerEvent) => { if (press?.id === event.pointerId) dismiss(); };
    document.addEventListener('pointerup', endPress, options);
    document.addEventListener('pointercancel', endPress, options);
    document.addEventListener('contextmenu', (event) => {
      if (!press || !withinSource(event.target)) return;
      event.preventDefault();
      event.stopPropagation();
    }, options);
    document.addEventListener('click', (event) => {
      // A completed hold on a truncated button must not activate that button on release.
      if (!held || !event.detail || !(event.target instanceof Node) || !held.contains(event.target)) return;
      held = null;
      event.preventDefault();
      event.stopPropagation();
    }, options);

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !source) return;
      if (tooltip.isConnected) {
        event.preventDefault();
        event.stopPropagation();
      }
      dismiss();
    }, options);
    document.addEventListener('scroll', (event) => { if (!withinTooltip(event.target)) dismiss(); }, options);
    window.addEventListener('resize', dismiss, options);
    window.addEventListener('blur', dismiss, options);
    return () => { listeners.abort(); dismiss(); };
  }, []);
}
