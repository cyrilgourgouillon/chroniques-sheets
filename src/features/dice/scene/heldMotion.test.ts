import assert from 'node:assert/strict';
import test from 'node:test';
import { Euler, Quaternion, Vector3 } from 'three';
import { createHeldMotion } from './heldMotion';

const FRAME = 1 / 60;
const STILL = { x: 0, y: 0 };
const flat = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.4);

function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = ((state * 1664525) + 1013904223) % (2 ** 32);
    return state / (2 ** 32);
  };
}

function record(seed: number, seconds: number) {
  const motion = createHeldMotion(flat, seededRandom(seed));
  return Array.from({ length: seconds * 60 }, () => {
    motion.hold(FRAME, STILL);
    return motion.rotation.clone();
  });
}

/** The turn from each frame to the next: the rhythm the eye recognizes. */
function turns(track: Quaternion[]) {
  return track.slice(1).map((pose, frame) => {
    const { x, y, z } = pose.clone().multiply(track[frame].clone().invert());
    return new Vector3(x, y, z);
  });
}

/** How much a motion resembles itself some time later, 1 being an exact repetition. */
function likeness(track: Quaternion[], seconds: number) {
  const steps = turns(track);
  const later = steps.slice(Math.round(seconds / FRAME));
  const power = (list: Vector3[]) => list.slice(0, later.length).reduce((sum, step) => sum + step.lengthSq(), 0);
  return later.reduce((sum, step, frame) => sum + step.dot(steps[frame]), 0) / Math.sqrt(power(steps) * power(later));
}

test('a held die starts from its pose and has no rhythm to recognize', () => {
  const track = record(1, 60);
  assert.ok(track[0].angleTo(flat) < 0.05);
  const later = Array.from({ length: 180 }, (_, index) => 2 + index / 10);
  assert.ok(Math.max(...later.map((seconds) => likeness(track, seconds))) < 0.6);

  // The measure does tell a repetition: this is how the dice used to turn.
  const regular = Array.from({ length: 3600 }, (_, frame) => {
    const turn = frame * FRAME;
    return new Quaternion().setFromEuler(new Euler(turn * 3, turn * 4.4, turn * 0.9));
  });
  assert.ok(Math.max(...later.map((seconds) => likeness(regular, seconds))) > 0.95);
});

test('dice held together each turn their own way, without a jolt', () => {
  const [one, other] = [record(2, 6), record(3, 6)];
  assert.ok(one.filter((pose, frame) => pose.angleTo(other[frame]) > 0.5).length > one.length * 0.7);
  const speeds = one.slice(1).map((pose, frame) => pose.angleTo(one[frame]) / FRAME);
  assert.ok(Math.max(...speeds) < 10);
  assert.ok(speeds.slice(1).every((speed, frame) => Math.abs(speed - speeds[frame]) < 1.2));
});

test('a die rolls the way the hand carries it', () => {
  // The same whims with and without a gesture to the right: the difference is the gesture.
  const [carried, still] = [STILL, STILL].map(() => createHeldMotion(new Quaternion(), () => 0.5));
  for (let frame = 0; frame < 6; frame += 1) {
    carried.hold(FRAME, { x: 0.3, y: 0 });
    still.hold(FRAME, STILL);
  }
  const top = (motion: typeof carried) => new Vector3(0, 0, 1).applyQuaternion(motion.rotation).x;
  assert.ok(top(carried) > top(still) + 0.2);
});

test('a die put back returns to its place, on the same face', () => {
  const motion = createHeldMotion(flat, seededRandom(4));
  for (let frame = 0; frame < 90; frame += 1) motion.hold(FRAME, STILL);
  assert.ok(motion.lift > 1);
  for (let frame = 0; frame < 60; frame += 1) motion.settle(FRAME);
  assert.ok(motion.lift < 0.01);
  assert.ok(motion.rotation.angleTo(flat) < 0.01);
});

test('a hand going round winds the die up, and lets go of it with its spin', () => {
  const spinAfter = (direction: number) => {
    const motion = createHeldMotion(new Quaternion(), () => 0.5);
    for (let frame = 0; frame < 45; frame += 1) {
      const angle = direction * frame * FRAME * 14;
      motion.hold(FRAME, { x: Math.cos(angle) * 0.4, y: Math.sin(angle) * 0.4 });
    }
    return motion.turn.z;
  };
  assert.ok(spinAfter(1) > 5);
  assert.ok(spinAfter(-1) < -5);
});
