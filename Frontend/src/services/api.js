// All calls to the backend live here.
// No leading "/" in the paths: the address is worked out from the page's own path,
// so it is /api/orders at "/" and /venkat/api/orders at "/venkat/".
async function request(path, options) {
  const response = await fetch(path, options)
  if (!response.ok) {
    let reason = ''
    try {
      const body = await response.json()
      reason = typeof body.detail === 'string' ? body.detail : body.error || 'invalid input'
    } catch {
      /* the reply had no JSON body */
    }
    throw new Error(`HTTP ${response.status}${reason ? ': ' + reason : ''}`)
  }
  return response.status === 204 ? null : response.json()
}

const json = (method, body) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

export const getOrders = () => request('api/orders')
export const createOrder = (order) => request('api/orders', json('POST', order))
export const updateOrder = (id, order) => request(`api/orders/${id}`, json('PUT', order))
export const deleteOrder = (id) => request(`api/orders/${id}`, { method: 'DELETE' })
export const getRate = () => request('api/rate')
