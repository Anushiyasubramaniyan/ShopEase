
import { useEffect, useState } from 'react'
import './admin-products.css'

const API_URL = 'http://localhost:5000'
const ITEMS_PER_PAGE = 5

function AdminProducts() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [selectedImage, setSelectedImage] = useState(null)
  const [preview, setPreview] = useState('')

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [sortOrder, setSortOrder] = useState('default')
  const [currentPage, setCurrentPage] = useState(1)

  const [form, setForm] = useState({
    name: '',
    category: 'Fashion',
    price: '',
    stock: '10',
    image: '',
    description: ''
  })

  const token = localStorage.getItem('shopease_token')

  // IMAGE PREVIEW
  useEffect(() => {
    if (!selectedImage) {
      setPreview(form.image || '')
      return
    }

    const imageUrl = URL.createObjectURL(selectedImage)
    setPreview(imageUrl)

    return () => URL.revokeObjectURL(imageUrl)
  }, [selectedImage, form.image])

  // FETCH PRODUCTS
  const fetchProducts = async () => {
    try {
      setLoading(true)

      const response = await fetch(`${API_URL}/api/products`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load products')
      }

      setProducts(Array.isArray(data) ? data : data.products || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [])

  // SEARCH AND CATEGORY FILTER
  const filteredProducts = products.filter((product) => {
    const matchesSearch = (product.name || '')
      .toLowerCase()
      .includes(search.toLowerCase())

    const matchesCategory =
      categoryFilter === 'All' ||
      product.category === categoryFilter

    return matchesSearch && matchesCategory
  })

  // PRODUCT SORTING
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    switch (sortOrder) {
      case 'low-high':
        return Number(a.price) - Number(b.price)

      case 'high-low':
        return Number(b.price) - Number(a.price)

      case 'a-z':
        return (a.name || '').localeCompare(b.name || '')

      case 'z-a':
        return (b.name || '').localeCompare(a.name || '')

      case 'stock-low':
        return Number(a.stock) - Number(b.stock)

      case 'stock-high':
        return Number(b.stock) - Number(a.stock)

      default:
        return 0
    }
  })

  // PAGINATION
  const totalPages = Math.ceil(sortedProducts.length / ITEMS_PER_PAGE)

  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE

  const currentProducts = sortedProducts.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE
  )

  // INPUT CHANGE
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  // IMAGE SELECTION
  const handleImageChange = (e) => {
    const file = e.target.files?.[0]

    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file')
      e.target.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be less than 5MB')
      e.target.value = ''
      return
    }

    setError('')
    setSelectedImage(file)
  }

  // RESET FORM
  const resetForm = () => {
    setForm({
      name: '',
      category: 'Fashion',
      price: '',
      stock: '10',
      image: '',
      description: ''
    })

    setSelectedImage(null)
    setEditingId(null)
  }

  // UPLOAD IMAGE
  const uploadImage = async () => {
    if (!selectedImage) {
      return form.image
    }

    const formData = new FormData()
    formData.append('image', selectedImage)

    const response = await fetch(
      `${API_URL}/api/admin/upload-image`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Image upload failed')
    }

    if (!data.imageUrl) {
      throw new Error('Image URL was not received')
    }

    return data.imageUrl
  }

  // ADD / UPDATE PRODUCT
  const handleSubmit = async (e) => {
    e.preventDefault()

    setMessage('')
    setError('')

    if (!token) {
      setError('Please login as admin')
      return
    }

    const stockValue = Number(form.stock)

    if (!Number.isInteger(stockValue) || stockValue < 0) {
      setError('Stock must be a valid non-negative whole number')
      return
    }

    try {
      setSaving(true)

      const imageUrl = await uploadImage()

      const url = editingId
        ? `${API_URL}/api/admin/products/${editingId}`
        : `${API_URL}/api/admin/products`

      const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ...form,
          image: imageUrl,
          price: Number(form.price),
          stock: stockValue
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Something went wrong')
      }

      setMessage(
        editingId
          ? 'Product updated successfully!'
          : 'Product added successfully!'
      )

      resetForm()
      setCurrentPage(1)
      await fetchProducts()

    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  // EDIT PRODUCT
  const handleEdit = (product) => {
    setEditingId(product.id)

    setForm({
      name: product.name || '',
      category: product.category || 'General',
      price: product.price || '',
      stock: String(product.stock ?? 10),
      image: product.image || '',
      description: product.description || ''
    })

    setSelectedImage(null)
    setMessage('')
    setError('')

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  // DELETE PRODUCT
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this product?'
    )

    if (!confirmed) return

    setMessage('')
    setError('')

    if (!token) {
      setError('Please login as admin')
      return
    }

    try {
      const response = await fetch(
        `${API_URL}/api/admin/products/${id}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete product')
      }

      setMessage('Product deleted successfully!')
      await fetchProducts()

    } catch (err) {
      setError(err.message)
    }
  }

  // STOCK STATUS
  const getStockStatus = (stock) => {
    const quantity = Number(stock ?? 0)

    if (quantity === 0) {
      return {
        label: 'Out of Stock',
        className: 'out-of-stock'
      }
    }

    if (quantity <= 5) {
      return {
        label: 'Low Stock',
        className: 'low-stock'
      }
    }

    return {
      label: 'In Stock',
      className: 'in-stock'
    }
  }

  return (
    <div className="admin-products-page">

      {/* HEADER */}
      <div className="admin-products-header">
        <div>
          <h1>Product Management</h1>
          <p>Add, edit and manage your ShopEase products.</p>
        </div>

        <span className="admin-product-count">
          Total Products: {products.length}
        </span>
      </div>

      {/* STOCK SUMMARY */}
      <div className="admin-stock-summary">
        <div className="admin-stock-card">
          <span>Total Stock</span>
          <h3>
            {products.reduce(
              (total, product) => total + Number(product.stock ?? 0),
              0
            )}
          </h3>
        </div>

        <div className="admin-stock-card">
          <span>Low Stock Products</span>
          <h3>
            {products.filter(
              (product) =>
                Number(product.stock ?? 0) > 0 &&
                Number(product.stock ?? 0) <= 5
            ).length}
          </h3>
        </div>

        <div className="admin-stock-card">
          <span>Out of Stock Products</span>
          <h3>
            {products.filter(
              (product) => Number(product.stock ?? 0) === 0
            ).length}
          </h3>
        </div>
      </div>

      {/* PRODUCT FORM */}
      <div className="admin-product-form-card">
        <h2>{editingId ? 'Edit Product' : 'Add New Product'}</h2>

        <form onSubmit={handleSubmit}>
          <div className="admin-form-grid">

            <div className="admin-form-group">
              <label>Product Name</label>
              <input
                type="text"
                name="name"
                placeholder="Enter product name"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="admin-form-group">
              <label>Category</label>
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
              >
                <option value="Fashion">Fashion</option>
                <option value="Accessories">Accessories</option>
                <option value="Electronics">Electronics</option>
                <option value="General">General</option>
              </select>
            </div>

            <div className="admin-form-group">
              <label>Price (₹)</label>
              <input
                type="number"
                name="price"
                placeholder="Enter price"
                min="0.01"
                step="0.01"
                value={form.price}
                onChange={handleChange}
                required
              />
            </div>

            <div className="admin-form-group">
              <label>Stock Quantity</label>
              <input
                type="number"
                name="stock"
                placeholder="Enter available quantity"
                min="0"
                step="1"
                value={form.stock}
                onChange={handleChange}
                required
              />
              <small>Enter 0 if the product is unavailable.</small>
            </div>

            <div className="admin-form-group">
              <label>Choose Product Image</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
              />

              <small>Maximum image size: 5MB.</small>

              {preview && (
                <div style={{ marginTop: '12px' }}>
                  <img
                    src={preview}
                    alt="Product preview"
                    style={{
                      width: '130px',
                      height: '130px',
                      objectFit: 'cover',
                      borderRadius: '10px',
                      border: '1px solid #ddd'
                    }}
                  />
                </div>
              )}
            </div>

            <div className="admin-form-group admin-description-group">
              <label>Description</label>
              <textarea
                name="description"
                placeholder="Enter product description"
                value={form.description}
                onChange={handleChange}
                rows="4"
              />
            </div>

          </div>

          {message && (
            <p className="admin-success-message">{message}</p>
          )}

          {error && (
            <p className="admin-error-message">{error}</p>
          )}

          <div className="admin-form-actions">
            <button type="submit" disabled={saving}>
              {saving
                ? 'Please wait...'
                : editingId
                  ? 'Update Product'
                  : 'Add Product'}
            </button>

            {editingId && (
              <button
                type="button"
                className="admin-cancel-btn"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* PRODUCT LIST */}
      <div className="admin-product-list-card">
        <h2>All Products</h2>

        {/* SEARCH, FILTER AND SORT */}
        <div className="admin-product-filters">

          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setCurrentPage(1)
            }}
          />

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value)
              setCurrentPage(1)
            }}
          >
            <option value="All">All Categories</option>
            <option value="Fashion">Fashion</option>
            <option value="Accessories">Accessories</option>
            <option value="Electronics">Electronics</option>
            <option value="General">General</option>
          </select>

          <select
            value={sortOrder}
            onChange={(e) => {
              setSortOrder(e.target.value)
              setCurrentPage(1)
            }}
          >
            <option value="default">Default Sorting</option>
            <option value="low-high">Price: Low to High</option>
            <option value="high-low">Price: High to Low</option>
            <option value="a-z">Name: A to Z</option>
            <option value="z-a">Name: Z to A</option>
            <option value="stock-low">Stock: Low to High</option>
            <option value="stock-high">Stock: High to Low</option>
          </select>

        </div>

        {loading ? (
          <p className="admin-loading">Loading products...</p>
        ) : sortedProducts.length === 0 ? (
          <p className="admin-loading">No products found.</p>
        ) : (
          <>
            <div className="admin-product-table-wrapper">
              <table className="admin-product-table">
                <thead>
                  <tr>
                    <th>Image</th>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {currentProducts.map((product) => {
                    const stockStatus = getStockStatus(product.stock)

                    return (
                      <tr key={product.id}>
                        <td>
                          {product.image ? (
                            <img
                              src={product.image}
                              alt={product.name}
                              className="admin-product-image"
                            />
                          ) : (
                            <div className="admin-no-image">
                              No Image
                            </div>
                          )}
                        </td>

                        <td>
                          <strong>{product.name}</strong>
                        </td>

                        <td>{product.category}</td>

                        <td>
                          ₹{Number(product.price).toLocaleString('en-IN')}
                        </td>

                        <td>
                          <strong>{product.stock ?? 0}</strong>
                        </td>

                        <td>
                          <span className={`admin-stock-status ${stockStatus.className}`}>
                            {stockStatus.label}
                          </span>
                        </td>

                        <td>
                          <div className="admin-product-actions">
                            <button
                              className="admin-edit-btn"
                              onClick={() => handleEdit(product)}
                            >
                              Edit
                            </button>

                            <button
                              className="admin-delete-btn"
                              onClick={() => handleDelete(product.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}
            <div className="admin-pagination">
              <p>
                Showing {startIndex + 1}–
                {Math.min(startIndex + ITEMS_PER_PAGE, sortedProducts.length)}
                {' '}of {sortedProducts.length} products
              </p>

              <div className="admin-pagination-buttons">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((page) => page - 1)}
                >
                  Previous
                </button>

                {Array.from({ length: totalPages }, (_, index) => (
                  <button
                    key={index}
                    className={
                      currentPage === index + 1 ? 'active' : ''
                    }
                    onClick={() => setCurrentPage(index + 1)}
                  >
                    {index + 1}
                  </button>
                ))}

                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((page) => page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default AdminProducts
