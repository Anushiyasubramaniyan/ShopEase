
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './admin-dashboard.css'

function AdminDashboard() {
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    totalUsers: 0,
    totalRevenue: 0
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const token = localStorage.getItem('shopease_token')

        const response = await fetch(
          'http://localhost:5000/api/admin/dashboard',
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Failed to load dashboard')
        }

        setStats(data)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchDashboard()
  }, [])

  const cards = [
    {
      title: 'Total Products',
      value: stats.totalProducts,
      icon: '📦'
    },
    {
      title: 'Total Orders',
      value: stats.totalOrders,
      icon: '🛒'
    },
    {
      title: 'Total Customers',
      value: stats.totalUsers,
      icon: '👥'
    },
    {
      title: 'Total Revenue',
      value: `₹${Number(stats.totalRevenue).toLocaleString('en-IN')}`,
      icon: '💰'
    }
  ]

  if (loading) {
    return <div className="admin-dashboard">Loading dashboard...</div>
  }

  return (
    <section className="admin-dashboard">

      <div className="admin-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p>Welcome to ShopEase administration panel</p>
        </div>

        <span className="admin-badge">Admin</span>
      </div>

      {error && (
        <div className="admin-error">
          {error}
        </div>
      )}

      {!error && (
        <>
          <div className="admin-stats">

            {cards.map((card) => (
              <div className="admin-stat-card" key={card.title}>
                <div className="admin-stat-icon">
                  {card.icon}
                </div>

                <div>
                  <p>{card.title}</p>
                  <h2>{card.value}</h2>
                </div>
              </div>
            ))}

          </div>

          <div className="admin-management">

            <h2>Management</h2>

            <div className="admin-actions">

              <Link to="/admin/products" className="admin-action-card">
                <span>📦</span>
                <h3>Manage Products</h3>
                <p>Add, edit and delete store products</p>
              </Link>

              <Link to="/admin/orders" className="admin-action-card">
                <span>📋</span>
                <h3>Manage Orders</h3>
                <p>View and manage customer orders</p>
              </Link>

              <Link to="/" className="admin-action-card">
                <span>🛍️</span>
                <h3>View Store</h3>
                <p>Visit the ShopEase store</p>
              </Link>

            </div>

          </div>
        </>
      )}

    </section>
  )
}

export default AdminDashboard
