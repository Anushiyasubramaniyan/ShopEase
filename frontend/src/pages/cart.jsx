
import { Link } from 'react-router-dom'
import './cart.css'

function Cart({
  cartItems,
  addToCart,
  decreaseQuantity,
  removeFromCart,
}) {
  const totalPrice = cartItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  )

  function handleIncrease(item) {
    const stock = Number(item.stock)

    if (
      item.stock !== undefined &&
      item.stock !== null &&
      item.quantity >= stock
    ) {
      alert(`Only ${stock} items available in stock!`)
      return
    }

    addToCart(item)
  }

  return (
    <section className="cart-page">
      <h1>My Shopping Cart 🛒</h1>

      {cartItems.length === 0 ? (
        <div className="empty-cart">
          <h2>Your cart is empty!</h2>
          <Link to="/">Continue Shopping</Link>
        </div>
      ) : (
        <>
          {cartItems.map((item) => (
            <div className="cart-page-item" key={item.id}>
              <img src={item.image || ''} alt={item.name} />

              <div className="cart-page-info">
                <h3>{item.name}</h3>
                <p>₹{item.price}</p>

                {item.stock !== undefined && (
                  <p>
                    Available Stock: {item.stock}
                  </p>
                )}

                <div className="quantity-controls">
                  <button onClick={() => decreaseQuantity(item.id)}>
                    −
                  </button>

                  <span>{item.quantity}</span>

                  <button onClick={() => handleIncrease(item)}>
                    +
                  </button>
                </div>

                <button
                  className="remove-btn"
                  onClick={() => removeFromCart(item.id)}
                >
                  Remove
                </button>
              </div>

              <strong>
                ₹{item.price * item.quantity}
              </strong>
            </div>
          ))}

          <div className="cart-summary">
            <h2>Total: ₹{totalPrice}</h2>

            <Link to="/checkout">
              <button>Proceed to Checkout</button>
            </Link>
          </div>
        </>
      )}
    </section>
  )
}

export default Cart
