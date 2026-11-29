import { create } from 'zustand';

interface ChildState {
  /** The child the parent app is showing right now. Always null for students and mentors. */
  childId: string | null;
  setChildId: (id: string | null) => void;
}

export const useChildStore = create<ChildState>((set) => ({
  childId: null,
  setChildId: (childId) => set({ childId }),
}));

/** For code outside React (the API client adds it to a parent's requests). */
export const activeChildId = () => useChildStore.getState().childId;
