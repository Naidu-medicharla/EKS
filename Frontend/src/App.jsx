import { useCallback, useEffect, useState } from 'react'
import OrdersTable from './components/OrdersTable.jsx'
import { getOrders } from './services/api.js'

export default function App() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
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
