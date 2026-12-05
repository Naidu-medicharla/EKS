import { useCallback, useEffect, useState } from 'react'
import OrdersTable from './components/OrdersTable.jsx'
import { getOrders, getRate } from './services/api.js'

export default function App() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [rate, setRate] = useState('loading...')

  const load = useCallback(async () => {
    // The two calls are separate: a slow internet API must not delay the orders.
    getRate()
      .then((r) => setRate(`₹${r.usd_to_inr} (${r.date})`))
      .catch(() => setRate('unavailable'))

    try {
      setData(await getOrders())
      setError('')
    } catch (e) {
      setData(null)
      setError(e.message)
    }
  }, [])

  // Load once when the page opens.
  useEffect(() => {
    load()
  }, [load])

  return (
    <main>
      <h1>Orders Portal</h1>
      <button onClick={load}>Refresh</button>
      <p>1 USD (external API): {rate}</p>
      {error && <p className="error">Backend call failed: {error}</p>}
      {data && (
        <>
          <p className="ok">Backend OK, served by: {data.served_by}</p>
          <OrdersTable orders={data.orders} />
        </>
      )}
    </main>
  )
}
