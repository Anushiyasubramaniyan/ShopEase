
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './profile.css'

function Profile() {
  const [user, setUser] = useState({
    id: '',
    name: '',
    email: ''
  })

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  // FETCH USER PROFILE
  useEffect(() => {
    fetchProfile()
  }, [])

  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem('shopease_token')

      const response = await fetch(
        'http://localhost:5000/api/profile',
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load profile')
      }

      setUser(data)

    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // HANDLE INPUT CHANGES
  const handleChange = (e) => {
    setUser({
      ...user,
      [e.target.name]: e.target.value
    })
  }

  // UPDATE PROFILE
  const handleSubmit = async (e) => {
    e.preventDefault()

    setSaving(true)
    setMessage('')
    setError('')

    try {
      const token = localStorage.getItem('shopease_token')

      const response = await fetch(
        'http://localhost:5000/api/profile',
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            name: user.name,
            email: user.email
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Profile update failed')
      }

      setUser(data.user)

      const savedUser = JSON.parse(
        localStorage.getItem('shopease_user') || '{}'
      )

      localStorage.setItem(
        'shopease_user',
        JSON.stringify({
          ...savedUser,
          ...data.user
        })
      )

      setMessage('Profile updated successfully!')

    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <h2 className="profile-loading">
        Loading profile...
      </h2>
    )
  }

  return (
    <section className="profile-container">

      <div className="profile-card">

        {/* PROFILE AVATAR */}

        <div className="profile-avatar">
          {user.name?.charAt(0).toUpperCase()}
        </div>

        <h1>My Profile</h1>

        <p className="profile-subtitle">
          Manage your ShopEase account
        </p>

        {/* SUCCESS MESSAGE */}

        {message && (
          <p className="profile-success">
            {message}
          </p>
        )}

        {/* ERROR MESSAGE */}

        {error && (
          <p className="profile-error">
            {error}
          </p>
        )}

        {/* PROFILE FORM */}

        <form
          onSubmit={handleSubmit}
          className="profile-form"
        >

          <div>
            <label>Full Name</label>

            <input
              type="text"
              name="name"
              value={user.name}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label>Email Address</label>

            <input
              type="email"
              name="email"
              value={user.email}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label>Account ID</label>

            <input
              type="text"
              value={user.id}
              disabled
            />
          </div>

          <button
            type="submit"
            disabled={saving}
          >
            {saving ? 'Updating...' : 'Update Profile'}
          </button>

        </form>

        {/* ACCOUNT LINKS */}

        <div className="profile-links">

          <Link to="/my-orders">
            My Orders
          </Link>

          <Link to="/wishlist">
            My Wishlist
          </Link>

          <Link to="/change-password">
            Change Password 🔒
          </Link>

        </div>

      </div>

    </section>
  )
}

export default Profile
