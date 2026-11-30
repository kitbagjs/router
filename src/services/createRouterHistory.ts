import { createBrowserHistory, createHashHistory, createMemoryHistory, createPath, History, Update } from '@/services/history'
import { isBrowser } from '@/utilities/isBrowser'
import { getUrlPath, parseUrl } from '@/services/urlParser'
import { createIsExternal } from '@/services/createIsExternal'

type NavigationPushOptions = {
  replace?: boolean,
  state?: unknown,
}

type NavigationUpdate = (url: string, options?: NavigationPushOptions) => void
type NavigationRefresh = () => void

type RouterHistory = History & {
  update: NavigationUpdate,
  refresh: NavigationRefresh,
  startListening: () => void,
  stopListening: () => void,
}

export type RouterHistoryMode = 'auto' | 'browser' | 'memory' | 'hash'

/** Called by the router while the traversal navigation is active. */
export type RouterHistoryTraversal = {
  commit: () => void,
  restore: () => void,
}

type RouterHistoryUpdate = Update & {
  traversal?: RouterHistoryTraversal,
}

type RouterHistoryOptions = {
  listener: (event: RouterHistoryUpdate) => void,
  mode?: RouterHistoryMode,
  initialUrl: string,
}

export function createRouterHistory({ mode, listener, initialUrl }: RouterHistoryOptions): RouterHistory {
  const history = createHistory(initialUrl, mode)
  const isExternal = createIsExternal(parseUrl(initialUrl).host)

  let updating = false
  let committed = { key: history.location.key, index: history.index }
  let restoring: string | undefined

  function remember(): void {
    committed = { key: history.location.key, index: history.index }
  }

  /**
   * History only understands paths, so an internal url is written without its host.
   */
  function getHistoryUrl(url: string): string {
    if (isExternal(url)) {
      return url
    }

    return getUrlPath(url)
  }

  const update: NavigationUpdate = (url, options) => {
    const historyUrl = getHistoryUrl(url)

    restoring = undefined
    updating = true

    try {
      if (options?.replace) {
        history.replace(historyUrl, options.state)
        return
      }

      history.push(historyUrl, options?.state)
    } finally {
      remember()
      updating = false
    }
  }

  const refresh: NavigationRefresh = () => {
    const url = createPath(history.location)

    history.replace(url)
  }

  let removeListener: (() => void) | undefined

  const startListening: () => void = () => {
    removeListener?.()
    removeListener = history.listen((event) => {
      if (updating) {
        return
      }

      if (event.action === 'POP' && event.location.key === restoring) {
        restoring = undefined

        return
      }

      restoring = undefined

      if (event.action !== 'POP') {
        listener(event)

        return
      }

      const traversal: RouterHistoryTraversal = {
        commit: remember,
        restore: () => {
          if (committed.index === null || history.index === null) {
            return
          }

          const delta = committed.index - history.index

          if (delta === 0) {
            return
          }

          restoring = committed.key
          history.go(delta)
        },
      }

      listener({ ...event, traversal })
    })
  }

  const stopListening: () => void = () => {
    restoring = undefined
    removeListener?.()
  }

  return {
    ...history,
    get index() {
      return history.index
    },
    get action() {
      return history.action
    },
    get location() {
      return history.location
    },
    update,
    refresh,
    startListening,
    stopListening,
  }
}

function createHistory(initialUrl: string, mode: RouterHistoryMode = 'auto'): History {
  switch (mode) {
    case 'auto':
      return isBrowser() ? createBrowserHistory() : createHistory(initialUrl, 'memory')
    case 'browser':
      return createBrowserHistory()
    case 'memory':
      return createMemoryHistory({ initialEntries: [getUrlPath(initialUrl)] })
    case 'hash':
      return createHashHistory()
    default:
      const exhaustive: never = mode
      throw new Error(`Switch is not exhaustive for mode: ${exhaustive}`)
  }
}
