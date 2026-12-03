/**
 * Anonymous page-view counter: on every page view the browser sends {path, ref, src, me, first} to the bot (first: the visit's first page, for the Telegram message)
 * (POST /hit on the Cloudflare Worker). No cookies, no IP stored. Statistics: the private dashboard.
 * The bot's address is runtimeConfig.public.statsUrl in nuxt.config.ts.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const base = useRuntimeConfig().public.statsUrl as string
  if (!base || typeof navigator.sendBeacon !== 'function') return

  // Your own views: open huskybites.dev/?me=1 once in each of your browsers (phone, laptop). From then on
  // this browser's views are marked "вы" in the statistics and left out of the counts; ?me=0 undoes it.
  let me = false
  try {
    const flag = new URLSearchParams(location.search).get('me')
    if (flag === '1') localStorage.setItem('hb-me', '1')
    if (flag === '0') localStorage.removeItem('hb-me')
    me = localStorage.getItem('hb-me') === '1'
  } catch { /* storage blocked: an ordinary view */ }

  let first = true
  const send = (path: string, query: Record<string, unknown>) => {
    const src = query.utm_source ?? query.src ?? null
    const body = JSON.stringify({ path, ref: first ? document.referrer : '', src: typeof src === 'string' ? src : null, me, first })
    first = false
    navigator.sendBeacon(`${base}/hit`, body) // text/plain: no CORS preflight
  }

  const router = useRouter()
  nuxtApp.hook('app:mounted', () => send(router.currentRoute.value.path, router.currentRoute.value.query))
  router.afterEach((to, from) => {
    if (!first && to.path !== from.path) send(to.path, to.query)
  })
})
