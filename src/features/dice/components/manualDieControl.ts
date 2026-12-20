interface DragOffset {
  x: number;
  y: number;
}

interface Stroke {
  end: DragOffset;
  delta: DragOffset;
  samples: number;
}

interface Grab {
  id: number;
  origin: DragOffset;
  offset: DragOffset;
  stroke?: Stroke;
  reversal?: Stroke;
}

const MIN_THROW_DISTANCE = 8;
const MIN_REVERSAL_DISTANCE = 12;
const MIN_REVERSAL_SAMPLES = 3;
const ESTABLISHED_STROKE_DISTANCE = 24;

function extendStroke(stroke: Stroke | undefined, end: DragOffset, step: DragOffset): Stroke {
  return {
    end,
    delta: {
      x: (stroke?.delta.x ?? 0) + step.x,
      y: (stroke?.delta.y ?? 0) + step.y,
    },
    samples: (stroke?.samples ?? 0) + 1,
  };
}

function trackMovement(grab: Grab, offset: DragOffset): Grab {
  const step = { x: offset.x - grab.offset.x, y: offset.y - grab.offset.y };
  if (!step.x && !step.y) return grab;

  const { stroke } = grab;
  if (!stroke || (step.x * stroke.delta.x) + (step.y * stroke.delta.y) >= 0) {
    return {
      ...grab, offset, stroke: extendStroke(stroke, offset, step), reversal: undefined,
    };
  }

  // An intentional reversal starts a new stroke. A brief recoil at lift-off does not.
  const reversal = extendStroke(grab.reversal, offset, step);
  const reverseDistance = Math.hypot(reversal.delta.x, reversal.delta.y);
  const outgrowsEarlyDrift = Math.hypot(stroke.delta.x, stroke.delta.y) < ESTABLISHED_STROKE_DISTANCE
    && reverseDistance >= ESTABLISHED_STROKE_DISTANCE;
  if (outgrowsEarlyDrift || (reversal.samples >= MIN_REVERSAL_SAMPLES && reverseDistance >= MIN_REVERSAL_DISTANCE)) {
    return {
      ...grab, offset, stroke: reversal, reversal: undefined,
    };
  }
  return { ...grab, offset, reversal };
}

export function createManualDieControl(
  label: string,
  face: string,
  {
    start, move, reset, throwDie,
  }: {
    start: () => void;
    move: (offset: DragOffset) => void;
    reset: () => void;
    throwDie: (offset: DragOffset, direction: DragOffset) => void;
  },
) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'dice-manual-die';
  button.textContent = face;
  button.setAttribute('aria-label', label);
  let grab: Grab | undefined;

  const release = () => {
    grab = undefined;
    delete button.dataset.grabbed;
  };
  const cancel = (event: PointerEvent) => {
    if (event.pointerId !== grab?.id) return;
    release();
    reset();
  };

  button.addEventListener('pointerdown', (event) => {
    if (grab || !event.isPrimary || event.button !== 0) return;
    grab = {
      id: event.pointerId,
      origin: { x: event.clientX, y: event.clientY },
      offset: { x: 0, y: 0 },
    };
    button.setPointerCapture(event.pointerId);
    button.dataset.grabbed = 'true';
    start();
  });
  button.addEventListener('pointermove', (event) => {
    if (!grab || event.pointerId !== grab.id) return;
    const { origin } = grab;
    // Some browsers batch multiple trackpad samples into a single pointermove.
    const samples = event.getCoalescedEvents?.() ?? [];
    grab = [...samples, event].reduce((current, { clientX, clientY }) => (
      trackMovement(current, { x: clientX - origin.x, y: clientY - origin.y })
    ), grab);
    move(grab.offset);
  });
  button.addEventListener('pointerup', (event) => {
    if (!grab || event.pointerId !== grab.id) return;
    // Lifting a finger can produce a displaced pointerup without a corresponding drag.
    const { stroke } = grab;
    release();
    if (stroke && Math.hypot(stroke.delta.x, stroke.delta.y) >= MIN_THROW_DISTANCE) throwDie(stroke.end, stroke.delta);
    else reset();
  });
  button.addEventListener('pointercancel', cancel);
  button.addEventListener('lostpointercapture', cancel);
  button.addEventListener('click', (event) => {
    // Keyboard and assistive technology can activate the button without a drag.
    if (event.detail === 0) throwDie({ x: 0, y: 0 }, { x: 0, y: 0 });
  });
  return button;
}
