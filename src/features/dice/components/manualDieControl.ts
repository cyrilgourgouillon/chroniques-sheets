interface DragOffset {
  x: number;
  y: number;
}

export function createManualDieControl(
  label: string,
  face: string,
  move: (offset: DragOffset) => void,
  throwDie: (offset: DragOffset) => void,
) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'dice-manual-die';
  button.textContent = face;
  button.setAttribute('aria-label', label);
  let grab: { id: number; x: number; y: number } | undefined;

  const offset = (event: PointerEvent) => ({
    x: event.clientX - (grab?.x ?? event.clientX),
    y: event.clientY - (grab?.y ?? event.clientY),
  });
  const reset = (event: PointerEvent) => {
    if (event.pointerId !== grab?.id) return;
    grab = undefined;
    delete button.dataset.grabbed;
    move({ x: 0, y: 0 });
  };

  button.addEventListener('pointerdown', (event) => {
    if (grab || event.button !== 0) return;
    grab = { id: event.pointerId, x: event.clientX, y: event.clientY };
    button.setPointerCapture(event.pointerId);
    button.dataset.grabbed = 'true';
  });
  button.addEventListener('pointermove', (event) => {
    if (event.pointerId === grab?.id) move(offset(event));
  });
  button.addEventListener('pointerup', (event) => {
    if (event.pointerId !== grab?.id) return;
    const delta = offset(event);
    reset(event);
    if (Math.hypot(delta.x, delta.y) >= 8) throwDie(delta);
  });
  button.addEventListener('pointercancel', reset);
  button.addEventListener('lostpointercapture', reset);
  button.addEventListener('click', (event) => {
    // Keyboard and assistive technology can activate the button without a drag.
    if (event.detail === 0) throwDie({ x: 0, y: 0 });
  });
  return button;
}
