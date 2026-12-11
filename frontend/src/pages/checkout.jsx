
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './checkout.css'

function Checkout({ cartItems, clearCart }) {
  const navigate = useNavigate()

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    pincode: '',
  })

  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const totalPrice = cartItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  )

  function handleChange(event) {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (cartItems.length === 0) {
      alert('Your cart is empty!')
      return
    }

    const token = localStorage.getItem('shopease_token')

    if (!token) {
      alert('Please login before placing an order.')
      navigate('/login')
      return
    }

    setLoading(true)
    setMessage('')

    try {
      const response = await fetch('http://localhost:5000/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          customer: formData,
          items: cartItems,
          paymentMethod: 'Cash on Delivery',
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Order placement failed')
        return
      }
const orderData = {
  orderId: data.orderId,
  customer: formData,
  items: cartItems,
  paymentMethod: 'Cash on Delivery',
  total: data.totalAmount
}

localStorage.setItem(
  'latestOrder',
  JSON.stringify(orderData)
)

      clearCart()
      navigate('/order-success')

    } catch (error) {
      console.error('Order Error:', error)
      setMessage('Unable to connect to server. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="checkout-page">
      <h1>Checkout</h1>

      <div className="checkout-container">
        <form className="checkout-form" onSubmit={handleSubmit}>
          <h2>Delivery Details</h2>

          <label>Full Name</label>
          <input
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="Enter your name"
            required
          />

          <label>Email Address</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="Enter your email"
            required
          />

          <label>Phone Number</label>
          <input
            type="tel"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            placeholder="Enter your phone number"
            pattern="[0-9]{10}"
            required
          />

          <label>Delivery Address</label>
          <textarea
            name="address"
            value={formData.address}
            onChange={handleChange}
            placeholder="Enter your full address"
            required
          />

          <label>City</label>
          <input
            name="city"
            value={formData.city}
            onChange={handleChange}
            placeholder="Enter city"
            required
          />

          <label>Pincode</label>
          <input
            name="pincode"
            value={formData.pincode}
            onChange={handleChange}
            placeholder="Enter pincode"
            pattern="[0-9]{6}"
            required
          />

          <h3>Payment Method</h3>
          <p>Cash on Delivery (COD)</p>

          {message && <p>{message}</p>}

          <button
            type="submit"
            className="place-order-btn"
            disabled={loading}
          >
            {loading ? 'Placing Order...' : 'Place Order'}
          </button>
        </form>

        <div className="checkout-summary">
          <h2>Order Summary</h2>

          {cartItems.map((item) => (
            <div className="summary-item" key={item.id}>
              <span>
                {item.name} × {item.quantity}
              </span>
              <span>
                ₹{item.price * item.quantity}
              </span>
            </div>
          ))}

          <h3>Total: ₹{totalPrice}</h3>
        </div>
      </div>
    </section>
  )
}

export default Checkout
