/**
 * The board-selection store — the navigation contract between the boards
 * list, its sidebar and the board detail. `selectedBoardId` is null while
 * the All Boards list shows; it names the open board when the board shows.
 * The board detail (the columns) reads this id and `closeBoard`; the list
 * and the sidebar only set it.
 */

import { create } from 'zustand'

interface BoardSelectionState {
  /** The open board's id; null while the All Boards list shows. */
  selectedBoardId: string | null
  /** Open a board by its id. */
  openBoard: (boardId: string) => void
  /** Close the open board and return to the All Boards list. */
  closeBoard: () => void
}

export const useBoardSelection = create<BoardSelectionState>((set) => ({
  selectedBoardId: null,
  openBoard: (boardId) => set({ selectedBoardId: boardId }),
  closeBoard: () => set({ selectedBoardId: null }),
}))