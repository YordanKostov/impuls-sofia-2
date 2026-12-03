import { useId, useRef, useState } from "react";
import { CENTER, toObjectPosition } from "../lib/coverPosition";

// Admin: choose which part of the cover photo shows, previewed in the card
// shapes the site uses (News list, and the Gallery when an album is made).
// Drag the photo in either preview, or use the arrow keys; both previews
// share one position ({ x, y } in percent, see lib/coverPosition.js).
const clamp = (value) => Math.min(100, Math.max(0, value));

function Frame({ label, shape, title, src, position, onChange, hintId }) {
  const frameRef = useRef(null);
  const drag = useRef(null);
  const [photo, setPhoto] = useState(null); // natural size, once loaded

  // How far the photo sticks out of this frame (px) along each axis; only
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
    // Dragging the photo down brings its top into view (a lower percentage);
    // an axis that doesn't overflow here keeps its value
    onChange({
      x: d.over.x > 1 ? clamp(d.start.x - ((e.clientX - d.x) / d.over.x) * 100) : d.start.x,
      y: d.over.y > 1 ? clamp(d.start.y - ((e.clientY - d.y) / d.over.y) * 100) : d.start.y,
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
    <div>
      <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-ink-500">{label}</p>
      <div
        ref={frameRef}
        tabIndex={0}
        role="group"
        aria-label={`Корица – ${label}`}
        aria-describedby={hintId}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
        className={`relative ${shape} cursor-grab touch-none select-none overflow-hidden bg-ink-100 shadow-soft active:cursor-grabbing`}
      >
        <img
          src={src}
          alt=""
          draggable="false"
          onLoad={(e) => setPhoto({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
          className="h-full w-full object-cover"
          style={{ objectPosition: toObjectPosition(position) }}
        />
        {/* The Gallery card's title covers the bottom of the photo */}
        {title !== undefined && (
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-ink-950/85 via-ink-950/15 to-transparent p-4">
            <p className="line-clamp-3 font-display text-xl font-semibold leading-tight text-white">
              {title || "Заглавие на албума"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CoverCropper({ src, title, position, onChange, withGallery }) {
  const hintId = useId();
  const shared = { src, position, onChange, hintId };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start gap-5">
        <Frame label="Новини" shape="aspect-[4/3] w-64 rounded-2xl" {...shared} />
        {withGallery && (
          <Frame label="Галерия" shape="aspect-[4/5] w-48 rounded-3xl" title={title} {...shared} />
        )}
      </div>
      <p id={hintId} className="text-sm leading-relaxed text-ink-700">
        Така ще изглежда корицата на сайта. Плъзнете снимката (или използвайте
        стрелките), за да изберете коя част да се вижда.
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
  );
}
