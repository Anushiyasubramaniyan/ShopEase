
import { useEffect, useState } from 'react'
import './admin-orders.css'

const API_URL = 'http://localhost:5000/api/admin/orders'

const statusOptions = [
  'Order Placed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled'
]

function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState(null)

  const token = localStorage.getItem('shopease_token')

  // FETCH ALL ORDERS
  const fetchOrders = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch orders')
      }

      setOrders(
        data.map(order => ({
          ...order,
          selectedStatus: order.order_status || 'Order Placed'
        }))
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  // CHANGE SELECTED STATUS
  const handleStatusChange = (orderId, newStatus) => {
    setOrders(previous =>
      previous.map(order =>
        order.id === orderId
          ? { ...order, selectedStatus: newStatus }
          : order
      )
    )
  }

  // UPDATE ORDER STATUS
  const updateStatus = async (orderId) => {
    try {
      setUpdatingId(orderId)
      setMessage('')
      setError('')

      const selectedOrder = orders.find(
        order => order.id === orderId
      )

      if (!selectedOrder) {
        throw new Error('Order not found')
      }

      const response = await fetch(
        `${API_URL}/${orderId}/status`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            status: selectedOrder.selectedStatus
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Status update failed')
      }

      setOrders(previous =>
        previous.map(order =>
          order.id === orderId
            ? {
                ...order,
                order_status: data.status,
                selectedStatus: data.status
              }
            : order
        )
      )

      setMessage(`Order #${orderId} status updated successfully!`)
    } catch (err) {
      setError(err.message)
    } finally {
      setUpdatingId(null)
    }
  }

  if (loading) {
    return (
      <div className="admin-orders-page">
        <h2>Loading Orders...</h2>
      </div>
    )
  }

  return (
    <div className="admin-orders-page">

      <div className="admin-orders-header">
        <div>
          <h1>Manage Orders</h1>
          <p>View and update customer orders</p>
        </div>

        <button
          className="refresh-orders-btn"
          onClick={fetchOrders}
        >
          Refresh Orders
        </button>
      </div>

      {message && (
        <div className="orders-success-message">
          {message}
        </div>
      )}

      {error && (
        <div className="orders-error-message">
          {error}
        </div>
      )}

      <div className="orders-count">
        Total Orders: {orders.length}
      </div>

      {orders.length === 0 ? (
        <div className="no-orders">
          <h3>No Orders Found</h3>
          <p>Customer orders will appear here.</p>
        </div>
      ) : (
        <div className="admin-orders-table-wrapper">
          <table className="admin-orders-table">

            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Email</th>
                <th>Amount</th>
                <th>Payment</th>
                <th>Current Status</th>
                <th>Update Status</th>
                <th>Date</th>
              </tr>
            </thead>

            <tbody>
              {orders.map(order => (
                <tr key={order.id}>

                  <td>#{order.id}</td>

                  <td>
                    {order.customer_name || order.user_name || 'Customer'}
                  </td>

                  <td>{order.email}</td>

                  <td>
                    ₹{Number(order.total_amount).toLocaleString('en-IN')}
                  </td>

                  <td>
                    {order.payment_method || 'COD'}
                  </td>

                  <td>
                    <span className="order-status-badge">
                      {order.order_status || 'Order Placed'}
                    </span>
                  </td>

                  <td>
                    <div className="status-update-control">

                      <select
                        value={order.selectedStatus}
                        onChange={(e) =>
                          handleStatusChange(order.id, e.target.value)
                        }
                      >
                        {statusOptions.map(status => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>

                      <button
                        className="update-status-btn"
                        onClick={() => updateStatus(order.id)}
                        disabled={
                          updatingId === order.id ||
                          order.selectedStatus === order.order_status
                        }
                      >
                        {updatingId === order.id
                          ? 'Saving...'
                          : 'Update'}
                      </button>

                    </div>
                  </td>

                  <td>
                    {order.created_at
                      ? new Date(order.created_at).toLocaleDateString()
                      : '-'}
                  </td>

                </tr>
              ))}
            </tbody>

          </table>
        </div>
      )}

    </div>
  )
}

export default AdminOrders
