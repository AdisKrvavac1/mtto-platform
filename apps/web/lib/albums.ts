import { apiSafe } from './api';

export type AlbumPhoto = { id: string; alt: string; caption: string; author: string; license: string };
export type AlbumSummary = { slug: string; title: string; description: string; place: string; sector: string | null; coverId: string | null; photoCount: number; updatedAt: string };
export type Album = Omit<AlbumSummary, 'photoCount'> & { photos: AlbumPhoto[] };

export const mediaUrl = (id: string) => `/api/media/${id}`;
export const listAlbums = () => apiSafe<AlbumSummary[]>('/albums', []);
export const getAlbum = (slug: string) => apiSafe<Album | null>(`/albums/${encodeURIComponent(slug)}`, null);

// Prije nego što Ministarstvo učita album kroz CMS, poznata zaštićena područja imaju naslovnu fotografiju portala.
export const FALLBACK: Record<string, { title: string; place: string; description: string; img: string; alt: string }> = {
  'hutovo-blato': { title: 'Park prirode Hutovo blato', place: 'Čapljina', img: '/fig/tile-hutovo.jpg', alt: 'Krajolik Hutova blata', description: 'Močvarno stanište uz donji tok Neretve, jedno od najvažnijih zimovališta ptica u regiji. Album prikazuje krajolik, staništa i posjetiteljsku infrastrukturu parka.' },
};
