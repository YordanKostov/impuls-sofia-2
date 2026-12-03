import { useId, useRef, useState } from "react";
import { CENTER, toObjectPosition } from "../lib/coverPosition";

// Admin: choose which part of an album's cover shows in the Gallery's 4:5
// cards by dragging the photo inside a card-shaped frame (or with the arrow
// keys). `position` is { x, y } in percent, see lib/coverPosition.js.
const clamp = (value) => Math.min(100, Math.max(0, value));

export default function CoverCropper({ src, title, position, onChange }) {
  const frameRef = useRef(null);
  const drag = useRef(null);
  const [photo, setPhoto] = useState(null); // natural size, once loaded
  const hintId = useId();

  // How far the photo sticks out of the frame (px) along each axis; only
  // that axis can move
  const overflow = () => {
    const frame = frameRef.current.getBoundingClientRect();
    const scale = Math.max(frame.width / photo.w, frame.height / photo.h);
    return { x: photo.w * scale - frame.width, y: photo.h * scale - frame.height };
  };

  const onPointerDown = (e) => {
    if (!photo) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, start: position, over: overflow() };
  };

  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    // Dragging the photo down brings its top into view (a lower percentage)
    onChange({
      x: d.over.x > 1 ? clamp(d.start.x - ((e.clientX - d.x) / d.over.x) * 100) : 50,
      y: d.over.y > 1 ? clamp(d.start.y - ((e.clientY - d.y) / d.over.y) * 100) : 50,
    });
  };

  const endDrag = () => {
    drag.current = null;
  };

  // Arrow keys move the photo like dragging would; Shift for bigger steps
  const onKeyDown = (e) => {
    const step = e.shiftKey ? 25 : 5;
    const moves = {
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
    };
    if (!moves[e.key]) return;
    e.preventDefault();
    const [dx, dy] = moves[e.key];
    onChange({ x: clamp(position.x + dx), y: clamp(position.y + dy) });
  };

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
      <div
        ref={frameRef}
        tabIndex={0}
        role="group"
        aria-label="Корица в Галерията"
        aria-describedby={hintId}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
        className="relative aspect-[4/5] w-56 shrink-0 cursor-grab touch-none select-none overflow-hidden rounded-3xl bg-ink-100 shadow-soft active:cursor-grabbing"
      >
        <img
          src={src}
          alt=""
          draggable="false"
          onLoad={(e) => setPhoto({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
          className="h-full w-full object-cover"
          style={{ objectPosition: toObjectPosition(position) }}
        />
        {/* The title covers the bottom of the card, as in the Gallery */}
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-ink-950/85 via-ink-950/15 to-transparent p-4">
          <p className="line-clamp-3 font-display text-xl font-semibold leading-tight text-white">
            {title || "Заглавие на албума"}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <p id={hintId} className="text-sm leading-relaxed text-ink-700">
          Така ще изглежда корицата на албума в Галерията. Плъзнете снимката (или
          използвайте стрелките), за да изберете коя част да се вижда.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onChange({ x: position.x, y: 0 })}
            className="btn-outline px-4 py-2 text-sm"
          >
            Отгоре
          </button>
          <button
            type="button"
            onClick={() => onChange(CENTER)}
            className="btn-outline px-4 py-2 text-sm"
          >
            Центрирай
          </button>
        </div>
      </div>
    </div>
  );
}
