const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })

export default function OrdersTable({ orders, rate, editingId, onEdit, onDelete }) {
  if (orders.length === 0) return <p className="muted">No orders yet. Add one above.</p>

  // Rupees = dollars x today's rate. Without a rate (external API down) we show a dash.
  const rupees = (dollars) => (rate === null ? '—' : inr.format(dollars * rate))

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Item</th>
            <th>Qty</th>
            <th>Price (USD)</th>
            <th>Price (INR)</th>
            <th>Total (INR)</th>
            <th className="actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id} className={order.id === editingId ? 'selected' : ''}>
              <td className="muted">#{order.id}</td>
              <td>{order.item}</td>
              <td>{order.qty}</td>
              <td>{usd.format(order.price_usd)}</td>
              <td>{rupees(order.price_usd)}</td>
              <td>{rupees(order.price_usd * order.qty)}</td>
              <td className="actions">
                <button className="small" onClick={() => onEdit(order)}>
                  Edit
                </button>
                <button className="small danger" onClick={() => onDelete(order.id)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
