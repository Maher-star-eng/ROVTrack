/**
 * rovStore.js
 * Zustand store bridging the Three.js render loop and the React UI.
 * The ocean scene writes rovState ('PATROL' | 'APPROACH'); UI reads it to add
 * the `.rov-near` glow to glass panels. Also holds sound + headlight state.
 */

import { create } from 'zustand';

export const useRovStore = create((set) => ({
  rovState: 'PATROL',
  setRovState: (rovState) => set({ rovState }),

  soundEnabled: false,
  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),

  lowEnd: false,
  setLowEnd: (lowEnd) => set({ lowEnd }),
}));
