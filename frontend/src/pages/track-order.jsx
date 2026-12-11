
import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import './track-order.css'

const steps = [
  'Order Placed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered'
]

function TrackOrder() {
  const [searchParams] = useSearchParams()
  const orderId = searchParams.get('orderId')

  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchOrder = async () => {
    try {
      setLoading(true)
      setError('')

      const token = localStorage.getItem('shopease_token')

      const response = await fetch(
        `http://localhost:5000/api/track-order/${orderId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to track order')
      }

      setOrder(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (orderId) {
      fetchOrder()
    } else {
      setError('Order ID is missing')
      setLoading(false)
    }
  }, [orderId])

  if (loading) {
    return (
      <div className="track-order-page">
        <h2>Loading order tracking...</h2>
      </div>
    )
  }

  if (error) {
    return (
      <div className="track-order-page">
        <div className="track-error">
          <h2>Unable to Track Order</h2>
          <p>{error}</p>
          <Link to="/my-orders">Back to My Orders</Link>
        </div>
      </div>
    )
  }

  const currentStatus = order?.order_status || 'Order Placed'
  const isCancelled = currentStatus === 'Cancelled'
  const currentStep = steps.indexOf(currentStatus)

  return (
    <div className="track-order-page">

      <div className="track-order-container">

        <div className="track-order-heading">
          <h1>Track Your Order</h1>
          <p>Order #{order.id}</p>
        </div>

        <div className="track-order-summary">
          <div>
            <span>Order Amount</span>
            <h3>
              ₹{Number(order.total_amount).toLocaleString('en-IN')}
            </h3>
          </div>

          <div>
            <span>Payment Method</span>
            <h3>{order.payment_method || 'COD'}</h3>
          </div>

          <div>
            <span>Order Date</span>
            <h3>
              {order.created_at
                ? new Date(order.created_at).toLocaleDateString()
                : '-'}
            </h3>
          </div>
        </div>

        <div className="tracking-status-card">

          <h2>Delivery Status</h2>

          {isCancelled ? (
            <div className="cancelled-status">
              <h3>Order Cancelled</h3>
              <p>This order has been cancelled.</p>
            </div>
          ) : (
            <div className="tracking-steps">

              {steps.map((step, index) => {
                const completed = currentStep >= index

                return (
                  <div
                    className={`tracking-step ${completed ? 'completed' : ''}`}
                    key={step}
                  >
                    <div className="tracking-circle">
                      {completed ? '✓' : index + 1}
                    </div>

                    <div className="tracking-step-text">
                      <h4>{step}</h4>
                      {completed && <p>Completed</p>}
                    </div>
                  </div>
                )
              })}

            </div>
          )}

          <div className="current-order-status">
            <span>Current Status</span>
            <strong>{currentStatus}</strong>
          </div>

          <button
            className="refresh-tracking-btn"
            onClick={fetchOrder}
          >
            Refresh Tracking
          </button>

        </div>

        <Link to="/my-orders" className="back-orders-link">
          ← Back to My Orders
        </Link>

      </div>

    </div>
  )
}

export default TrackOrder
