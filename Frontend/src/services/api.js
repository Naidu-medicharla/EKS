// All calls to the backend live here.
async function get(path) {
  const response = await fetch(path)
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}

// No leading "/": the address is worked out from the page's own path,
// so it is /api/orders at "/" and /venkat/api/orders at "/venkat/".
export const getOrders = () => get('api/orders')
export const getRate = () => get('api/rate')
