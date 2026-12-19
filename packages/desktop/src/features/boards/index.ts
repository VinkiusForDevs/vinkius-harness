/**
 * Entry of the boards feature: the registry knows the view and its sidebar.
 * The sidebar and the list set the board selection; the board detail
 * consumes it.
 */

import { registerView } from '@vinkius/ui/navigation'
import { BoardsSidebar } from './components/boards-sidebar'
import { BoardsRoot } from './boards-root'

registerView({
  id: 'boards',
  labelKey: 'boards.nav',
  component: BoardsRoot,
  sidebar: BoardsSidebar,
  leftSidebar: 'open',
})