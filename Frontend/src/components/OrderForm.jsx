import { useEffect, useState } from 'react'

// One form for both "add" and "edit". When `editing` is set, it edits that order.
export default function OrderForm({ editing, onSave, onCancel }) {
  const [item, setItem] = useState('')
  const [qty, setQty] = useState(1)

  useEffect(() => {
    setItem(editing ? editing.item : '')
    setQty(editing ? editing.qty : 1)
  }, [editing])

  const submit = async (event) => {
    event.preventDefault()
    if (await onSave({ item, qty: Number(qty) })) {
      setItem('')
      setQty(1)
    }
  }

  return (
    <form onSubmit={submit}>
      <label className="grow">
        Item
        <input
          placeholder="e.g. Headphones"
          value={item}
          maxLength={100}
          required
          onChange={(e) => setItem(e.target.value)}
        />
      </label>
      <label>
        Quantity
        <input
          type="number"
          min="1"
          max="1000"
          value={qty}
          required
          onChange={(e) => setQty(e.target.value)}
        />
      </label>
      <button type="submit" className="primary">
        {editing ? 'Save changes' : 'Add order'}
      </button>
      {editing && (
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      )}
    </form>
  )
}
