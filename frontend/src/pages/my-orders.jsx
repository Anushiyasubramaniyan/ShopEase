
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './my-orders.css'

function MyOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchOrders = async () => {
    try {
      setLoading(true)
      setError('')

      const token = localStorage.getItem('shopease_token')

      const response = await fetch(
        'http://localhost:5000/api/my-orders',
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to fetch orders')
      }

      setOrders(Array.isArray(data) ? data : data.orders || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  if (loading) {
    return (
      <div className="my-orders-page">
        <h2>Loading your orders...</h2>
      </div>
    )
  }

  return (
    <div className="my-orders-page">

      <div className="my-orders-header">
        <div>
          <h1>My Orders</h1>
          <p>View and track your purchases</p>
        </div>

        <button onClick={fetchOrders} className="refresh-orders-btn">
          Refresh
        </button>
      </div>

      {error && (
        <div className="orders-error-message">
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="empty-orders">
          <h2>No Orders Yet!</h2>
          <p>Your placed orders will appear here.</p>
          <Link to="/">Continue Shopping</Link>
        </div>
      ) : (
        <div className="my-orders-list">

          {orders.map(order => (
            <div className="my-order-card" key={order.id}>

              <div className="my-order-top">
                <div>
                  <h3>Order #{order.id}</h3>
                  <p>
                    {order.created_at
                      ? new Date(order.created_at).toLocaleDateString()
                      : '-'}
                  </p>
                </div>

                <span className="my-order-status">
                  {order.order_status || 'Order Placed'}
                </span>
              </div>

              <div className="my-order-details">
                <p>
                  <strong>Total Amount:</strong>{' '}
                  ₹{Number(order.total_amount).toLocaleString('en-IN')}
                </p>

                <p>
                  <strong>Payment:</strong>{' '}
                  {order.payment_method || 'COD'}
                </p>
              </div>

              <div className="my-order-items">
                <h4>Ordered Products</h4>

                {order.items?.map(item => (
                  <div className="my-order-item" key={item.id}>
                    <span>{item.product_name}</span>
                    <span>Qty: {item.quantity}</span>
                    <span>
                      ₹{Number(item.price).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>

              <Link
                to={`/track-order?orderId=${order.id}`}
                className="track-order-link"
              >
                Track Order
              </Link>

            </div>
          ))}

        </div>
      )}

    </div>
  )
}

export default MyOrders
