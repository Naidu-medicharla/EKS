export default function OrdersTable({ orders, onEdit, onDelete }) {
  if (orders.length === 0) return <p>No orders yet. Add one above.</p>

  return (
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>Item</th>
          <th>Qty</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {orders.map((order) => (
          <tr key={order.id}>
            <td>{order.id}</td>
            <td>{order.item}</td>
            <td>{order.qty}</td>
            <td>
              <button onClick={() => onEdit(order)}>Edit</button>{' '}
              <button onClick={() => onDelete(order.id)}>Delete</button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
