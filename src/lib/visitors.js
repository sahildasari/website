import { useEffect, useState } from 'react'
import { site } from '../data/pages/metadata'

// The totals live on Abacus, a free counter service that needs no account. Opening
// /hit adds one to a counter and answers with its new value; /get only reads it.
const counters = 'https://abacus.jasoncameron.dev'
const namespace = 'visitors-k7q2m9x4'
const beatEvery = 30_000

// Only people on the live site are counted. Local previews and automated browsers just read.
const counting =
  typeof window !== 'undefined' &&
  window.location.hostname === new URL(site.url).hostname &&
  !navigator.webdriver

async function counter(action, key) {
  const response = await fetch(`${counters}/${action}/${namespace}/${key}`, { cache: 'no-store' })
  // A counter exists once something has been counted.
  if (response.status === 404) return 0
  if (!response.ok) throw new Error(`Abacus answered ${response.status}`)
  return (await response.json()).value
}

// Adds one the first time, then only reads for as long as `storage` remembers.
async function countOnce(key, storage) {
  const flag = `counted-${key}`
  const value = await counter(counting && !storage.getItem(flag) ? 'hit' : 'get', key)
  if (counting) storage.setItem(flag, '1')
  return value
}

let request

// A visit is one browser tab session. A unique visitor is one browser.
function loadTotals() {
  request ??= (async () => {
    const [visits, unique] = await Promise.all([
      countOnce('visits', window.sessionStorage),
      countOnce('unique', window.localStorage),
    ])
    return { visits, unique }
  })().catch(() => null)

  return request
}

// Null until the totals arrive, and for good if the service is down.
export function useVisitors() {
  const [totals, setTotals] = useState(null)
  const [onSite, setOnSite] = useState(1)

  useEffect(() => {
    let mounted = true
    loadTotals().then((loaded) => mounted && setTotals(loaded))
    return () => {
      mounted = false
    }
  }, [])

  // Every open tab adds one to a shared counter every 30 seconds, so however much
  // it grew between two of our own turns is how many people are here.
  useEffect(() => {
    if (!counting) return undefined

    let timer
    let last

    async function beat() {
      const value = await counter('hit', 'beat').catch(() => undefined)
      if (document.hidden) return
      if (value !== undefined && last !== undefined) setOnSite(Math.max(1, value - last))
      last = value
    }

    // Tabs in the background don't count as being here.
    function restart() {
      clearInterval(timer)
      last = undefined
      if (document.hidden) return
      beat()
      timer = setInterval(beat, beatEvery)
    }

    restart()
    document.addEventListener('visibilitychange', restart)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', restart)
    }
  }, [])

  return totals && { ...totals, onSite }
}
