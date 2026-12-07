import { useCallback, useEffect, useState } from 'react'
import OrderForm from './components/OrderForm.jsx'
import OrdersTable from './components/OrdersTable.jsx'
import { createOrder, deleteOrder, getOrders, getRate, updateOrder } from './services/api.js'

export default function App() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [rate, setRate] = useState({ value: null, note: 'loading' })
  const [checking, setChecking] = useState(false)
  const [editing, setEditing] = useState(null)

  // Browser -> our backend (/api/rate) -> external API on the internet.
  const refreshRate = useCallback(async () => {
    setChecking(true)
    try {
      const r = await getRate()
      const time = new Date().toLocaleTimeString()
      setRate({ value: r.usd_to_inr, note: `rate of ${r.date}, checked ${time}` })
    } catch {
      setRate({ value: null, note: 'external API unavailable' })
    }
    setChecking(false)
  }, [])

  const load = useCallback(async () => {
    try {
      setData(await getOrders())
      setError('')
    } catch (e) {
      setData(null)
      setError(e.message)
    }
  }, [])

  // Load once when the page opens. The two calls are separate: a slow internet API must not delay the orders.
  useEffect(() => {
    load()
    refreshRate()
  }, [load, refreshRate])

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

  // The badge in the top bar: which backend pod answered, or that none did.
  let status = { style: '', text: 'Connecting...' }
  if (data) status = { style: 'up', text: `Served by ${data.served_by}` }
  else if (error) status = { style: 'down', text: 'Backend unavailable' }

  const orders = data ? data.orders : []
  const totalQty = orders.reduce((sum, order) => sum + order.qty, 0)

  return (
    <>
      <header>
        <div className="header-inner">
          <div>
            <h1>Orders Portal</h1>
            <p>Running on Amazon EKS</p>
          </div>
          <span className={`status ${status.style}`}>
            <span className="dot" />
            {status.text}
          </span>
        </div>
      </header>

      <main>
        <section className="stats">
          <div className="card stat">
            <span>Total orders</span>
            <strong>{data ? orders.length : '—'}</strong>
            <small>from PostgreSQL</small>
          </div>
          <div className="card stat">
            <span>Total quantity</span>
            <strong>{data ? totalQty : '—'}</strong>
            <small>items across all orders</small>
          </div>
          <div className="card stat">
            <span>1 USD</span>
            <strong>{rate.value === null ? '—' : `₹${rate.value}`}</strong>
            <small>{rate.note}</small>
            <button className="small" onClick={refreshRate} disabled={checking}>
              {checking ? 'Checking...' : 'Refresh rate'}
            </button>
          </div>
        </section>

        {error && <div className="error">Request failed: {error}</div>}

        <section className="card panel">
          <h2>{editing ? `Edit order #${editing.id}` : 'New order'}</h2>
          <OrderForm editing={editing} onSave={save} onCancel={() => setEditing(null)} />
        </section>

        <section className="card panel">
          <div className="panel-head">
            <h2>Orders</h2>
            <button className="small" onClick={load}>
              Refresh
            </button>
          </div>
          {data ? (
            <OrdersTable
              orders={orders}
              rate={rate.value}
              editingId={editing?.id}
              onEdit={setEditing}
              onDelete={(id) => change(() => deleteOrder(id))}
            />
          ) : (
            <p className="muted">{error ? 'Orders could not be loaded.' : 'Loading orders...'}</p>
          )}
        </section>
      </main>
    </>
  )
}
