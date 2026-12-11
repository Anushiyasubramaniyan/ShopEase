import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import './Navbar.css'

function Navbar({ cartCount }) {
  const location = useLocation()
  const navigate = useNavigate()

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('shopease_user')) || null
    } catch {
      return null
    }
  })

  useEffect(() => {
    try {
      setUser(JSON.parse(localStorage.getItem('shopease_user')) || null)
    } catch {
      setUser(null)
    }
  }, [location.pathname])

  function handleLogout() {
    localStorage.removeItem('shopease_token')
    localStorage.removeItem('shopease_user')

    setUser(null)
    navigate('/')
  }

  return (
    <nav className="navbar">
      <Link to="/" className="logo">
        ShopEase<span>.</span>
      </Link>

      <ul className="nav-links">
        <li><Link to="/">Home</Link></li>
        <li><Link to="/">Products</Link></li>
        <li>About</li>
        <li>Contact</li>
        <li><Link to="/wishlist">Wishlist ❤️</Link></li>
        <Link to="/profile">My Profile</Link>
      </ul>

      <div className="nav-actions">
        {user ? (
          <>
            <span>Hi, {user.name}</span>
            <Link to="/my-orders">My Orders</Link>
            <button onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}

        <Link to="/cart" className="cart-btn">
          Cart 🛒 ({cartCount})
        </Link>
      </div>
    </nav>
  )
}

export default Navbar