// All calls to the backend live here.
async function get(path) {
  const response = await fetch(path)
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}

export const getOrders = () => get('/api/orders')
export const getRate = () => get('/api/rate')
