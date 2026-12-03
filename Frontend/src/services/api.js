// All calls to the backend live here.
export async function getOrders() {
  const response = await fetch('/api/orders')
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}
