export function scrollToTop(): void {
  const reset = () => {
    try {
      window.scrollTo(0, 0)
    } catch {
    }
    try {
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0
    } catch {
    }
    try {
      document.dispatchEvent(new CustomEvent('vinkius:reset-scroll'))
    } catch {
    }
    try {
      document.querySelectorAll<HTMLElement>('*').forEach((el) => {
        if (el.scrollTop) el.scrollTop = 0
      })
    } catch {
    }
  }
  reset()
  requestAnimationFrame(() => requestAnimationFrame(reset))
}

