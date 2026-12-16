import { ChevronsUp, Hand } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";
import { touchInput, useWorldStore } from "./worldStore";

export const isTouchDevice = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;

const RADIUS = 52;

/** Virtual joystick (left) and action button (right) for phones & tablets */
export function TouchControls({ canInteract }: { canInteract: boolean }) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const origin = useRef<{ x: number; y: number; id: number } | null>(null);

  const release = () => {
    origin.current = null;
    touchInput.active = false;
    touchInput.x = 0;
    touchInput.y = 0;
    setKnob({ x: 0, y: 0 });
  };

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    origin.current = { x: r.left + r.width / 2, y: r.top + r.height / 2, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
    onMove(e);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const o = origin.current;
    if (!o || o.id !== e.pointerId) return;
    let dx = e.clientX - o.x;
    let dy = e.clientY - o.y;
    const len = Math.hypot(dx, dy);
    if (len > RADIUS) {
      dx = (dx / len) * RADIUS;
      dy = (dy / len) * RADIUS;
    }
    touchInput.active = true;
    touchInput.x = dx / RADIUS;
    touchInput.y = -dy / RADIUS;
    setKnob({ x: dx, y: dy });
  };

  const act = () => {
    const w = useWorldStore.getState();
    if (w.dialog) w.advanceDialog();
    else w.interact();
  };

  return (
    <>
      <div
        className="absolute bottom-8 left-8 z-30 grid h-36 w-36 touch-none place-items-center rounded-full border border-white/20 bg-black/25 backdrop-blur-sm"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={release}
        onPointerCancel={release}
        aria-label="Joystick gerak"
      >
        <div
          className="h-16 w-16 rounded-full border-2 border-gold/70 bg-gold/30 shadow-lg"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>
      <button
        type="button"
        onPointerDown={() => (touchInput.jump = true)}
        className="absolute right-32 bottom-8 z-30 grid h-14 w-14 touch-none place-items-center rounded-full border border-white/30 bg-black/35 text-parchment backdrop-blur-sm"
        aria-label="Lompat"
      >
        <ChevronsUp className="h-6 w-6" />
      </button>
      <button
        type="button"
        onClick={act}
        disabled={!canInteract}
        className="absolute right-8 bottom-10 z-30 grid h-20 w-20 touch-none place-items-center rounded-full border-2 border-gold bg-gold/85 text-ink shadow-xl disabled:opacity-35"
        aria-label="Aksi"
      >
        <Hand className="h-8 w-8" />
      </button>
    </>
  );
}
