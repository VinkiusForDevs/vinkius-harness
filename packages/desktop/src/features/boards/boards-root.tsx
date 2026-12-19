/**
 * The boards root: it navigates between the All Boards list and the open
 * board. The selection lives in `board-selection`: null shows the list, an
 * id shows the board. The detail host below is the seam the board view
 * (columns, task cards) fills: that component reads `selectedBoardId` and
 * `closeBoard` from the selection store.
 */

import { AllBoardsView } from './components/all-boards-view'
import { BoardView } from './components/board-view'
import { BoardDialogsHost } from './components/board-dialogs'
import { useBoardSelection } from './store/board-selection'

export function BoardsRoot() {
  const selectedBoardId = useBoardSelection((state) => state.selectedBoardId)

  return (
    <>
      {selectedBoardId !== null ? (
        <div data-slot="board-detail-host" className="flex min-h-0 flex-1 flex-col">
          <BoardView boardId={selectedBoardId} />
        </div>
      ) : (
        <AllBoardsView />
      )}
      <BoardDialogsHost />
    </>
  )
}