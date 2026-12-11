
import { Link } from 'react-router-dom'
import './order-success.css'

function OrderSuccess() {
  // SAFELY GET ORDER DATA
  let order = null

  try {
    const savedOrder = localStorage.getItem('latestOrder')

    if (savedOrder && savedOrder !== 'undefined') {
      order = JSON.parse(savedOrder)
    }
  } catch (error) {
    console.error('Order data error:', error)
    order = null
  }

  const customer = order?.customer || {}
  const items = Array.isArray(order?.items) ? order.items : []

  return (
    <section className="success-page">
      <div className="success-card">

        <div className="success-icon">✓</div>

        <h1>Order Placed Successfully!</h1>

        <p>
          Thank you for shopping with ShopEase.
          Your order has been received.
        </p>

        {order ? (
          <div className="success-details">

            <h3>Order Summary</h3>

            {customer.name && (
              <p>Customer: {customer.name}</p>
            )}

            {order.orderId && (
              <p>Order ID: {order.orderId}</p>
            )}

            <p>
              Payment: {order.paymentMethod || 'Cash on Delivery'}
            </p>

            <p>
              Total Amount: ₹
              {Number(order.total || 0).toLocaleString('en-IN')}
            </p>

            <h4>Ordered Products</h4>

            {items.length > 0 ? (
              items.map((item, index) => (
                <p key={item.id || item.product_id || index}>
                  {item.name || item.product_name} × {item.quantity}
                </p>
              ))
            ) : (
              <p>Order item details are unavailable.</p>
            )}

          </div>
        ) : (
          <div className="success-details">
            <p>
              Your order confirmation details are unavailable.
              Please check My Orders for your order status.
            </p>
          </div>
        )}

        <div className="success-actions">
          <Link to="/my-orders" className="continue-btn">
            View My Orders
          </Link>

          <Link to="/" className="continue-btn">
            Continue Shopping
          </Link>
        </div>

      </div>
    </section>
  )
}

export default OrderSuccess
