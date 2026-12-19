import { create } from 'zustand'

/**
 * The plan door (Fase 3) is not ported to the shell: the mock transport never
 * refuses a board for plan limits, so a refusal never fires. The seam answers
 * nothing until that port lands. The door store is the composer's seam in the
 * meantime: it holds the door's flag and trigger, nothing else.
 */

export function openBoardPlanDoorOnRefusal(_error: unknown, _reason: string): void {
  void _error
  void _reason
}

/** What opened the door: the refusal that named it, for the lead projection. */
export type BoardPlanDoorTrigger = 'board_create' | 'task_create' | 'task_duplicate' | 'board_run'

interface BoardsPlanDoorState {
  open: boolean
  /** The trigger that opened the door, so the projection names what the buyer tried. */
  trigger: BoardPlanDoorTrigger | null
  openDoor: (trigger: BoardPlanDoorTrigger) => void
  close: () => void
}

/** Stub awaiting the plan-door port: the shell has no tracking pixel yet. */
export const useBoardsPlanDoorStore = create<BoardsPlanDoorState>((set) => ({
  open: false,
  trigger: null,
  openDoor: (trigger) => {
    // No tracking pixel in the shell yet: the door opens on state alone.
    set({ open: true, trigger })
  },
  close: () => set({ open: false, trigger: null }),
}))