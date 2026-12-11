
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './wishlist.css'

function Wishlist() {
  const [wishlist, setWishlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('shopease_wishlist')) || []
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem('shopease_wishlist', JSON.stringify(wishlist))
  }, [wishlist])

  function removeFromWishlist(id) {
    setWishlist((previous) =>
      previous.filter((product) => product.id !== id)
    )
  }

  return (
    <section className="wishlist-section">
      <h1>My Wishlist ❤️</h1>
      <p>Your favourite products</p>

      {wishlist.length === 0 ? (
        <div className="empty-wishlist">
          <h2>Your wishlist is empty!</h2>
          <p>Add your favourite products to your wishlist.</p>
          <Link to="/">Explore Products</Link>
        </div>
      ) : (
        <div className="wishlist-grid">
          {wishlist.map((product) => (
            <div className="wishlist-card" key={product.id}>
              <Link to={`/product/${product.id}`}>
                <img src={product.image} alt={product.name} />
              </Link>

              <h3>{product.name}</h3>

              <p>
                ₹{Number(product.price).toLocaleString('en-IN')}
              </p>

              <Link to={`/product/${product.id}`}>
                View Product
              </Link>

              <button onClick={() => removeFromWishlist(product.id)}>
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export default Wishlist
