import { create } from 'zustand';
import type { Quality } from './engine/motion';
import { cloneLook, normalizeLook, uid, usesGardenScene, type Look } from './model/look';
import { BUILT_IN_PRESETS } from './model/presets';
import { prepareSource } from './engine/source';

const STORAGE_KEY = 'patterns.saved.v1';

function loadSaved(): Look[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<Look>[]).map(normalizeLook) : [];
  } catch {
    return [];
  }
}
function persist(saved: Look[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    /* storage unavailable: keep in memory */
  }
}

type Patch = (l: Look) => void;

/** The uploaded photo. Lives outside the Look so documents stay small and shareable. */
export type Photo = { bitmap: ImageBitmap; file: File; name: string; key: string; sourceWidth: number; sourceHeight: number; illustration: boolean };
let photoRequest = 0;

export type State = {
  look: Look;
  playing: boolean;
  photo: Photo | null;
  quality: Quality; // live stage render scale, not export
  setQuality: (q: Quality) => void;
  setPhotoFile: (file: File) => Promise<void>;
  clearPhoto: () => void;
  saved: Look[]; // user presets + versions
  presets: Look[]; // built-in
  update: (patch: Patch) => void;
  load: (l: Look) => void;
  setPlaying: (p: boolean) => void;
  saveVersion: () => void;
  saveAsNew: (name: string) => void;
  deleteSaved: (id: string, version: number) => void;
};

/** Canvas size that matches an image's aspect, longest side 1920. */
export function sizeForImage(w: number, h: number) {
  const k = 1920 / Math.max(w, h);
  return { w: Math.max(16, Math.round(w * k)), h: Math.max(16, Math.round(h * k)) };
}

export const useStore = create<State>((set, get) => ({
  look: cloneLook(BUILT_IN_PRESETS[0]),
  playing: true,
  photo: null,
  quality: ((): Quality => {
    try {
      const q = localStorage.getItem('patterns.quality');
      return q === 'high' || q === 'medium' || q === 'low' ? q : 'auto';
    } catch {
      return 'auto';
    }
  })(),
  setQuality: (quality) => {
    try {
      localStorage.setItem('patterns.quality', quality);
    } catch {
      /* ignore */
    }
    set({ quality });
  },

  setPhotoFile: async (file) => {
    if (!file.type.startsWith('image/')) throw new Error('Please drop an image file.');
    const request = ++photoRequest;
    // Keep the original file for export; only the live preview is capped.
    const raw = await createImageBitmap(file);
    const sourceWidth = raw.width, sourceHeight = raw.height;
    const max = 2048;
    const k = Math.min(1, max / Math.max(raw.width, raw.height));
    const bitmap = k < 1 ? await createImageBitmap(raw, { resizeWidth: Math.round(raw.width * k), resizeHeight: Math.round(raw.height * k), resizeQuality: 'high' }) : raw;
    if (bitmap !== raw) raw.close();
    if (request !== photoRequest) { bitmap.close(); return; }
    const illustration = prepareSource(bitmap).illustration;
    get().photo?.bitmap.close();
    // the canvas follows the image so nothing is cropped away
    const size = usesGardenScene(get().look, true) ? get().look.size : sizeForImage(bitmap.width, bitmap.height);
    set({ photo: { bitmap, file, sourceWidth, sourceHeight, illustration, name: file.name, key: uid() }, look: { ...get().look, size } });
  },

  clearPhoto: () => {
    photoRequest++;
    get().photo?.bitmap.close();
    set({ photo: null });
  },
  saved: loadSaved(),
  presets: BUILT_IN_PRESETS,

  update: (patch) =>
    set((s) => {
      const l = cloneLook(s.look);
      patch(l);
      return { look: l };
    }),

  load: (l) => {
    const next = cloneLook(l);
    const p = get().photo;
    if (p && !usesGardenScene(next, true)) next.size = sizeForImage(p.bitmap.width, p.bitmap.height); // image effects retain the photo's aspect
    set({ look: next });
  },
  setPlaying: (playing) => set({ playing }),

  saveVersion: () => {
    const { look, saved } = get();
    const existing = saved.filter((s) => s.id === look.id);
    const version = existing.length ? Math.max(...existing.map((s) => s.version)) + 1 : 1;
    const snap = { ...cloneLook(look), version };
    const next = [...saved, snap];
    persist(next);
    set({ saved: next, look: { ...look, version } });
  },

  saveAsNew: (name) => {
    const { look, saved } = get();
    const snap = { ...cloneLook(look), id: uid(), name: name || 'Untitled', version: 1 };
    const next = [...saved, snap];
    persist(next);
    set({ saved: next, look: cloneLook(snap) });
  },

  deleteSaved: (id, version) => {
    const next = get().saved.filter((s) => !(s.id === id && s.version === version));
    persist(next);
    set({ saved: next });
  },

}));
