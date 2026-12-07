import { useCallback, useEffect, useState } from 'react'
import OrderForm from './components/OrderForm.jsx'
import OrdersTable from './components/OrdersTable.jsx'
import { createOrder, deleteOrder, getOrders, getRate, updateOrder } from './services/api.js'

export default function App() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [rate, setRate] = useState('loading...')
  const [editing, setEditing] = useState(null)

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

  // Runs a change (add, edit, delete), then reloads the list. Returns true if it worked.
  const change = async (action) => {
    try {
      await action()
      setEditing(null)
      await load()
      return true
    } catch (e) {
      setError(e.message)
      return false
    }
  }

  const save = (order) =>
    change(() => (editing ? updateOrder(editing.id, order) : createOrder(order)))

  return (
    <main>
      <h1>Orders Portal</h1>
      <p>1 USD (external API): {rate}</p>
      <OrderForm editing={editing} onSave={save} onCancel={() => setEditing(null)} />
      <button onClick={load}>Refresh</button>
      {error && <p className="error">Request failed: {error}</p>}
      {data && (
        <>
          <p className="ok">Backend OK, served by: {data.served_by}</p>
          <OrdersTable
            orders={data.orders}
            onEdit={setEditing}
            onDelete={(id) => change(() => deleteOrder(id))}
          />
        </>
      )}
    </main>
  )
}
