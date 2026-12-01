import type { LiveGame } from './game.ts';

/**
 * Live games are saved on this laptop only (browser localStorage), after every
 * tap, so closing the tab or losing Wi-Fi loses nothing. Player names typed
 * before the game live here and nowhere else.
 */
const INDEX = 'scorebook-live-index';
const key = (id: string) => `scorebook-live:${id}`;

function readIndex(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(INDEX) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch { return []; }
}

export function listGames(): LiveGame[] {
  return readIndex().map(loadGame).filter((g): g is LiveGame => !!g).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function loadGame(id: string): LiveGame | null {
  try {
    const g = JSON.parse(localStorage.getItem(key(id)) ?? 'null');
    return g && typeof g === 'object' && Array.isArray(g.marks) ? (g as LiveGame) : null;
  } catch { return null; }
}

/** Returns false if the browser refused to save (storage full or blocked). */
export function saveGame(g: LiveGame): boolean {
  try {
    localStorage.setItem(key(g.id), JSON.stringify(g));
    const idx = readIndex();
    if (!idx.includes(g.id)) localStorage.setItem(INDEX, JSON.stringify([...idx, g.id]));
    return true;
  } catch { return false; }
}

export function deleteGame(id: string) {
  try {
    localStorage.removeItem(key(id));
    localStorage.setItem(INDEX, JSON.stringify(readIndex().filter(x => x !== id)));
  } catch { /* nothing to do */ }
}

export const newId = () => (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`);
