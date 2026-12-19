import { create } from 'zustand'

/**
 * Which Boards dialog is open. Each Boards screen (sidebar, All Boards,
 * board) opens the same dialogs: the create door (with an optional Space
 * preset), the edit door (one board) and the archive door (one board). The
 * shell keeps these dialogs only: the task editor, the schedule pick and the
 * task notice belong to screens the shell does not port yet.
 */

export type BoardDialogState =
  | { mode: 'create'; spaceId?: string }
  | { mode: 'edit'; boardId: string }
  | null

interface BoardsUiState {
  boardDialog: BoardDialogState
  archiveBoardId: string | null
  openBoardDialog: (state: Exclude<BoardDialogState, null>) => void
  closeBoardDialog: () => void
  openArchive: (boardId: string) => void
  closeArchive: () => void
}

export const useBoardsUiStore = create<BoardsUiState>((set) => ({
  boardDialog: null,
  archiveBoardId: null,
  openBoardDialog: (boardDialog) => set({ boardDialog }),
  closeBoardDialog: () => set({ boardDialog: null }),
  openArchive: (archiveBoardId) => set({ archiveBoardId }),
  closeArchive: () => set({ archiveBoardId: null }),
}))