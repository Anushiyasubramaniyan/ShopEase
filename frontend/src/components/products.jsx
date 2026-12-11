
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './Products.css'

function Products({ addToCart }) {
  const [products, setProducts] = useState([])
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('default')
  const [category, setCategory] = useState('All')

  const [wishlist, setWishlist] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem('shopease_wishlist')
      )
      return Array.isArray(saved) ? saved : []
    } catch {
      return []
    }
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function fetchProducts() {
      try {
        const response = await fetch(
          'http://localhost:5000/api/products'
        )

        if (!response.ok) {
          throw new Error('Failed to fetch products')
        }

        const data = await response.json()

        const productList = Array.isArray(data)
          ? data
          : Array.isArray(data.products)
            ? data.products
            : []

        setProducts(productList)

        if (!Array.isArray(data) && !Array.isArray(data.products)) {
          console.error('Unexpected products API response:', data)
          setError('Product data format is incorrect.')
        }
      } catch (error) {
        console.error('Products Error:', error)
        setError('Unable to load products. Please try again.')
      } finally {
        setLoading(false)
      }
    }

    fetchProducts()
  }, [])

  useEffect(() => {
    localStorage.setItem(
      'shopease_wishlist',
      JSON.stringify(wishlist)
    )
  }, [wishlist])

  function toggleWishlist(product) {
    setWishlist((previous) => {
      const safeWishlist = Array.isArray(previous) ? previous : []

      const exists = safeWishlist.some(
        (item) => item.id === product.id
      )

      if (exists) {
        return safeWishlist.filter(
          (item) => item.id !== product.id
        )
      }

      return [...safeWishlist, product]
    })
  }

  // CHECK STOCK STATUS
  function getStockStatus(stock) {
    const quantity = Number(stock ?? 0)

    if (quantity <= 0) {
      return {
        label: 'Out of Stock',
        className: 'out-of-stock'
      }
    }

    if (quantity <= 5) {
      return {
        label: `Only ${quantity} left`,
        className: 'low-stock'
      }
    }

    return {
      label: 'In Stock',
      className: 'in-stock'
    }
  }

  // ADD TO CART WITH STOCK CHECK
  function handleAddToCart(product) {
    const availableStock = Number(product.stock ?? 0)

    if (availableStock <= 0) {
      return
    }

    addToCart(product)
  }

  const safeProducts = Array.isArray(products) ? products : []

  const filteredProducts = safeProducts
    .filter((product) =>
      product.name?.toLowerCase().includes(search.toLowerCase())
    )
    .filter((product) =>
      category === 'All' || product.category === category
    )
    .sort((a, b) => {
      if (sort === 'low-high') {
        return Number(a.price) - Number(b.price)
      }

      if (sort === 'high-low') {
        return Number(b.price) - Number(a.price)
      }

      return 0
    })

  return (
    <section className="products-section">

      <h2>Our Products</h2>

      <p className="products-subtitle">
        Explore our latest collection
      </p>

      <div className="product-controls">

        <input
          type="text"
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="All">All Categories</option>
          <option value="Fashion">Fashion</option>
          <option value="Accessories">Accessories</option>
          <option value="Electronics">Electronics</option>
          <option value="General">General</option>
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="default">Sort By</option>
          <option value="low-high">Price: Low to High</option>
          <option value="high-low">Price: High to Low</option>
        </select>

      </div>

      {loading && <p>Loading products...</p>}

      {error && <p>{error}</p>}

      {!loading && !error && filteredProducts.length === 0 && (
        <p className="no-products">No products found.</p>
      )}

      <div className="products-grid">

        {filteredProducts.map((product) => {
          const isWishlisted = wishlist.some(
            (item) => item.id === product.id
          )

          const stockStatus = getStockStatus(product.stock)
          const isOutOfStock = Number(product.stock ?? 0) <= 0

          return (
            <div className="product-card" key={product.id}>

              <button
                className="wishlist-btn"
                onClick={() => toggleWishlist(product)}
                aria-label="Toggle wishlist"
              >
                {isWishlisted ? '❤️' : '🤍'}
              </button>

              <Link to={`/product/${product.id}`}>
                <img
                  src={product.image}
                  alt={product.name}
                />
              </Link>

              <div className="product-info">

                <h3>
                  <Link
                    to={`/product/${product.id}`}
                    className="product-name-link"
                  >
                    {product.name}
                  </Link>
                </h3>

                <p className="product-category">
                  {product.category}
                </p>

                <p>
                  ₹{Number(product.price).toLocaleString('en-IN')}
                </p>

                <p className={`product-stock-status ${stockStatus.className}`}>
                  {stockStatus.label}
                </p>

                <button
                  onClick={() => handleAddToCart(product)}
                  disabled={isOutOfStock}
                  className={isOutOfStock ? 'out-of-stock-btn' : ''}
                >
                  {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
                </button>

              </div>
            </div>
          )
        })}

      </div>
    </section>
  )
}

export default Products
