// Which part of a cover photo shows in its cards: a CSS object-position in
// percent, stored in albums.cover_position and articles.cover_position.
// { x: 50, y: 0 } = centred, from the top. Covers without one are centred.
export const CENTER = { x: 50, y: 50 };

export const toObjectPosition = ({ x, y }) => `${Math.round(x)}% ${Math.round(y)}%`;

// "50% 16%" -> { x: 50, y: 16 }; anything else (or nothing) -> centred
export function fromObjectPosition(value) {
  const match = /^\s*(-?[\d.]+)%\s+(-?[\d.]+)%\s*$/.exec(value || "");
  return match ? { x: Number(match[1]), y: Number(match[2]) } : CENTER;
}

// Style for an <img class="object-cover"> showing an album's or article's cover
export const coverStyle = (item) =>
  item?.cover_position ? { objectPosition: item.cover_position } : undefined;
