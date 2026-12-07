export default function OrdersTable({ orders, editingId, onEdit, onDelete }) {
  if (orders.length === 0) return <p className="muted">No orders yet. Add one above.</p>

  return (
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>Item</th>
          <th>Qty</th>
          <th className="actions">Actions</th>
        </tr>
      </thead>
      <tbody>
        {orders.map((order) => (
          <tr key={order.id} className={order.id === editingId ? 'selected' : ''}>
            <td className="muted">#{order.id}</td>
            <td>{order.item}</td>
            <td>{order.qty}</td>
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
  )
}
