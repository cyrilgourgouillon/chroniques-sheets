export interface DragOffset {
  x: number;
  y: number;
}

export interface DieRelease {
  /** Where the die leaves the hand, relative to where it was picked up. */
  offset: DragOffset;
  /** Direction of the gesture, without a length: the speed says how hard it was. */
  direction: DragOffset;
  /** Pixels per second. Undefined without a gesture, as from the keyboard. */
  speed?: number;
}

interface Sample extends DragOffset {
  time: number;
}

interface Stroke {
  end: DragOffset;
  delta: DragOffset;
  samples: Sample[];
}

interface Grab {
  id: number;
  origin: DragOffset;
  offset: DragOffset;
  movedAt: number;
  stroke?: Stroke;
  reversal?: Stroke;
}

const MIN_THROW_DISTANCE = 8;
const MIN_REVERSAL_DISTANCE = 12;
const MIN_REVERSAL_SAMPLES = 3;
const ESTABLISHED_STROKE_DISTANCE = 24;
/** The end of the gesture sets the speed. A hand that has stopped for this long lets the die drop. */
const SPEED_WINDOW_MS = 100;
/** Fast pointers can report several samples at once. */
const MIN_SPEED_INTERVAL_MS = 8;

function extendStroke(stroke: Stroke | undefined, end: Sample, step: DragOffset): Stroke {
  return {
    end: { x: end.x, y: end.y },
    delta: {
      x: (stroke?.delta.x ?? 0) + step.x,
      y: (stroke?.delta.y ?? 0) + step.y,
    },
    samples: [...(stroke?.samples ?? []), end],
  };
}

function trackMovement(previous: Grab, sample: Sample): Grab {
  const offset = { x: sample.x, y: sample.y };
  const step = { x: offset.x - previous.offset.x, y: offset.y - previous.offset.y };
  if (!step.x && !step.y) return previous;

  const grab = { ...previous, offset, movedAt: sample.time };
  const { stroke } = grab;
  if (!stroke || (step.x * stroke.delta.x) + (step.y * stroke.delta.y) >= 0) {
    return {
      ...grab, stroke: extendStroke(stroke, sample, step), reversal: undefined,
    };
  }

  // An intentional reversal starts a new stroke. A brief recoil at lift-off does not.
  const reversal = extendStroke(grab.reversal, sample, step);
  const reverseDistance = Math.hypot(reversal.delta.x, reversal.delta.y);
  const outgrowsEarlyDrift = Math.hypot(stroke.delta.x, stroke.delta.y) < ESTABLISHED_STROKE_DISTANCE
    && reverseDistance >= ESTABLISHED_STROKE_DISTANCE;
  if (outgrowsEarlyDrift || (reversal.samples.length >= MIN_REVERSAL_SAMPLES && reverseDistance >= MIN_REVERSAL_DISTANCE)) {
    return { ...grab, stroke: reversal, reversal: undefined };
  }
  return { ...grab, reversal };
}

function releaseSpeed({ samples }: Stroke, movedAt: number, releasedAt: number) {
  if (releasedAt - movedAt > SPEED_WINDOW_MS) return 0;
  const last = samples[samples.length - 1];
  const first = samples.find(({ time }) => last.time - time <= SPEED_WINDOW_MS) ?? last;
  // A stroke reported as a single sample has only its own length to go by.
  const from = first === last ? { x: 0, y: 0, time: last.time - SPEED_WINDOW_MS } : first;
  const elapsed = Math.max(MIN_SPEED_INTERVAL_MS, last.time - from.time);
  return (Math.hypot(last.x - from.x, last.y - from.y) / elapsed) * 1000;
}

export function createManualDieControl(
  label: string,
  {
    start, move, reset, throwDie, touch,
  }: {
    start: () => void;
    move: (offset: DragOffset) => void;
    reset: () => void;
    throwDie: (release: DieRelease) => void;
    /** Pressed and let go without going anywhere. */
    touch?: () => void;
  },
) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'dice-manual-die';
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
      movedAt: event.timeStamp,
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
    grab = [...samples, event].reduce((current, { clientX, clientY, timeStamp }) => (
      trackMovement(current, { x: clientX - origin.x, y: clientY - origin.y, time: timeStamp })
    ), grab);
    move(grab.offset);
  });
  button.addEventListener('pointerup', (event) => {
    if (!grab || event.pointerId !== grab.id) return;
    // Lifting a finger can produce a displaced pointerup without a corresponding drag.
    const { stroke, movedAt } = grab;
    release();
    if (stroke && Math.hypot(stroke.delta.x, stroke.delta.y) >= MIN_THROW_DISTANCE) {
      throwDie({
        offset: stroke.end, direction: stroke.delta, speed: releaseSpeed(stroke, movedAt, event.timeStamp),
      });
    } else {
      reset();
      if (!stroke) touch?.();
    }
  });
  button.addEventListener('pointercancel', cancel);
  button.addEventListener('lostpointercapture', cancel);
  button.addEventListener('click', (event) => {
    // Keyboard and assistive technology can activate the button without a drag.
    if (event.detail === 0) throwDie({ offset: { x: 0, y: 0 }, direction: { x: 0, y: 0 } });
  });
  return button;
}
