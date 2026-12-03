// Which part of an album's cover shows in its cards: a CSS object-position in
// percent, stored in albums.cover_position. { x: 50, y: 0 } = centred, from
// the top. Albums without one are centred.
export const CENTER = { x: 50, y: 50 };

export const toObjectPosition = ({ x, y }) => `${Math.round(x)}% ${Math.round(y)}%`;

// Style for an <img class="object-cover"> showing an album's cover
export const coverStyle = (album) =>
  album?.cover_position ? { objectPosition: album.cover_position } : undefined;
