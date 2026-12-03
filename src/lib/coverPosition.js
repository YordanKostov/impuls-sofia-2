// Which part of a cover photo shows in its cards: a CSS object-position in
// percent, stored in albums.cover_position and articles.cover_position.
// { x: 50, y: 0 } = centred, from the top. Covers without one are centred.
export const CENTER = { x: 50, y: 50 };

export const toObjectPosition = ({ x, y }) => `${Math.round(x)}% ${Math.round(y)}%`;

// Style for an <img class="object-cover"> showing an album's or article's cover
export const coverStyle = (item) =>
  item?.cover_position ? { objectPosition: item.cover_position } : undefined;
