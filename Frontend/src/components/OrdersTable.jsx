export default function OrdersTable({ orders }) {
  return (
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>Item</th>
          <th>Qty</th>
        </tr>
      </thead>
      <tbody>
        {orders.map((order) => (
          <tr key={order.id}>
            <td>{order.id}</td>
            <td>{order.item}</td>
            <td>{order.qty}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
