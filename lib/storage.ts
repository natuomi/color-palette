import type { SavedPalette } from "./colorUtils";

const KEY = "color_palette_saved";

export function loadSaved(): SavedPalette[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

export function savePalette(palette: SavedPalette): void {
  const existing = loadSaved();
  localStorage.setItem(KEY, JSON.stringify([palette, ...existing].slice(0, 20)));
}

export function deletePalette(id: string): void {
  const existing = loadSaved();
  localStorage.setItem(KEY, JSON.stringify(existing.filter((p) => p.id !== id)));
}
