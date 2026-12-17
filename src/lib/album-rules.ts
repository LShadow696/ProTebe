export function albumTitle(value: string): string {
  const title = value.trim();
  if (!title || title.length > 60) throw new Error("Název alba musí mít 1 až 60 znaků.");
  return title;
}

export function photosInAlbum<T extends { album_id?: string | null; favorite: boolean }>(photos: T[], album: string, favorites = false): T[] {
  return photos.filter((photo) => (!favorites || photo.favorite) && (
    !album || (album === "unfiled" ? !photo.album_id : photo.album_id === album)
  ));
}