import { registerView, setDefaultView } from '@vinkius/ui/navigation'
import { SessionSidebar } from './session-sidebar'
import { SessionView } from './session-view'

/** Entry of the sessions feature: the registry knows the view and its sidebar. */
registerView({
  id: 'sessions',
  labelKey: 'nav.sessions',
  component: SessionView,
  sidebar: SessionSidebar,
  leftSidebar: 'open',
})
setDefaultView('sessions')