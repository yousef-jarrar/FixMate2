export function notify(text) {
  window.dispatchEvent(new CustomEvent('tekram:notice', { detail: text }))
}

export function openOffer(event, navigate, url, state, id) {
  if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
    !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  event.preventDefault()
  const source = event.currentTarget.closest('article')?.querySelector('img')
  if (!source) return navigate(url, { state })
  source.style.viewTransitionName = 'offer-photo'
  const change = document.startViewTransition(async () => {
    source.style.removeProperty('view-transition-name')
    navigate(url, { state })
    await new Promise(resolve => {
      const observer = new MutationObserver(check)
      const timer = setTimeout(done, 450)
      function done() { clearTimeout(timer); observer.disconnect(); resolve() }
      function check() {
        if (document.querySelector('[data-offer-image="' + id + '"]')) done()
      }
      observer.observe(document.body, { childList: true, subtree: true })
      check()
    })
  })
  change.finished.finally(() => source.style.removeProperty('view-transition-name'))
}
