
import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import './App.css'

import Navbar from './components/navbar.jsx'
import Products from './components/products.jsx'
import ProtectedRoute from './components/protected-route.jsx'

import ProductDetails from './pages/product-details.jsx'
import Wishlist from './pages/wishlist.jsx'
import Profile from './pages/profile.jsx'
import ChangePassword from './pages/change-password.jsx'
import TrackOrder from './pages/track-order.jsx'
import AdminDashboard from './pages/admin-dashboard.jsx'
import AdminProducts from './pages/admin-products.jsx'

import Login from './pages/login.jsx'
import Register from './pages/register.jsx'
import Cart from './pages/cart.jsx'
import Checkout from './pages/checkout.jsx'
import OrderSuccess from './pages/order-success.jsx'
import MyOrders from './pages/my-orders.jsx'
import AdminOrders from './pages/admin-orders.jsx'

function AdminRoute({ children }) {
  const user = JSON.parse(localStorage.getItem('shopease_user') || 'null')

  if (!localStorage.getItem('shopease_token')) {
    return <Navigate to="/login" replace />
  }

  if (user?.role !== 'admin') {
    return <Navigate to="/" replace />
  }

  return children
}

function App() {
  const [cartItems, setCartItems] = useState(() => {
    try {
      const savedCart = localStorage.getItem('shopease_cart')
      return savedCart ? JSON.parse(savedCart) : []
    } catch (error) {
      console.error('Cart loading error:', error)
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem('shopease_cart', JSON.stringify(cartItems))
  }, [cartItems])

  // ADD TO CART WITH STOCK VALIDATION
  function addToCart(product) {
    const availableStock = Number(product.stock ?? 0)

    if (availableStock <= 0) {
      alert('This product is currently out of stock!')
      return
    }

    const existingItem = cartItems.find(
      (item) => item.id === product.id
    )

    if (existingItem && existingItem.quantity >= availableStock) {
      alert(`Only ${availableStock} items available in stock!`)
      return
    }

    setCartItems((previousItems) => {
      const currentItem = previousItems.find(
        (item) => item.id === product.id
      )

      if (currentItem) {
        return previousItems.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }

      return [...previousItems, { ...product, quantity: 1 }]
    })
  }

  // DECREASE CART QUANTITY
  function decreaseQuantity(productId) {
    setCartItems((previousItems) =>
      previousItems
        .map((item) =>
          item.id === productId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    )
  }

  // REMOVE PRODUCT FROM CART
  function removeFromCart(productId) {
    setCartItems((previousItems) =>
      previousItems.filter((item) => item.id !== productId)
    )
  }

  // CLEAR CART AFTER ORDER
  function clearCart() {
    setCartItems([])
  }

  const cartCount = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  )

  return (
    <BrowserRouter>
      <Navbar cartCount={cartCount} />

      <Routes>
        <Route
          path="/"
          element={
            <>
              <section className="hero-section">
                <div className="hero-content">
                  <h1>
                    Discover Your <span>Perfect Style</span>
                  </h1>
                  <p>
                    Explore the latest trends and shop your favourite products
                    at amazing prices.
                  </p>
                  <button className="shop-btn">Shop Now</button>
                </div>
              </section>

              <Products addToCart={addToCart} />
            </>
          }
        />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route
          path="/cart"
          element={
            <Cart
              cartItems={cartItems}
              addToCart={addToCart}
              decreaseQuantity={decreaseQuantity}
              removeFromCart={removeFromCart}
            />
          }
        />

        <Route
          path="/checkout"
          element={
            <ProtectedRoute>
              <Checkout cartItems={cartItems} clearCart={clearCart} />
            </ProtectedRoute>
          }
        />

        <Route
          path="/my-orders"
          element={
            <ProtectedRoute>
              <MyOrders />
            </ProtectedRoute>
          }
        />

        <Route
          path="/change-password"
          element={
            <ProtectedRoute>
              <ChangePassword />
            </ProtectedRoute>
          }
        />

        <Route
          path="/track-order"
          element={
            <ProtectedRoute>
              <TrackOrder />
            </ProtectedRoute>
          }
        />

        <Route path="/wishlist" element={<Wishlist />} />

        <Route
          path="/product/:id"
          element={<ProductDetails addToCart={addToCart} />}
        />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />

        <Route
          path="/order-success"
          element={
            <ProtectedRoute>
              <OrderSuccess />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminDashboard />
            </AdminRoute>
          }
        />

        <Route
          path="/admin/orders"
          element={
            <AdminRoute>
              <AdminOrders />
            </AdminRoute>
          }
        />

        <Route
          path="/admin/products"
          element={
            <AdminRoute>
              <AdminProducts />
            </AdminRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
