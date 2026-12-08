import { createStore, del, entries, set, clear } from 'idb-keyval'

export type GalleryItem = { id: string; createdAt: number; layout: string; blob: Blob }

const store = createStore('mochi-booth', 'gallery')

export const saveToGallery = (item: GalleryItem) => set(item.id, item, store)

export async function listGallery(): Promise<GalleryItem[]> {
  const all = await entries<string, GalleryItem>(store)
  return all.map(([, v]) => v).sort((a, b) => b.createdAt - a.createdAt)
}

export const deleteFromGallery = (id: string) => del(id, store)
export const clearGallery = () => clear(store)
