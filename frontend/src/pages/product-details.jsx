
import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import './product-details.css'

function ProductDetails({ addToCart }) {
  const { id } = useParams()
  const navigate = useNavigate()

  const [product, setProduct] = useState(null)
  const [reviews, setReviews] = useState([])
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    async function fetchProductAndReviews() {
      try {
        const [productResponse, reviewResponse] = await Promise.all([
          fetch('http://localhost:5000/api/products'),
          fetch(`http://localhost:5000/api/reviews/${id}`)
        ])

        if (!productResponse.ok || !reviewResponse.ok) {
          throw new Error('Unable to load product information')
        }

        const productData = await productResponse.json()
        const reviewData = await reviewResponse.json()

        const productList = Array.isArray(productData)
          ? productData
          : Array.isArray(productData.products)
            ? productData.products
            : []

        const selectedProduct = productList.find(
          (item) => String(item.id) === id
        )

        if (!selectedProduct) {
          setError('Product not found')
        } else {
          setProduct(selectedProduct)
        }

        setReviews(reviewData.reviews || [])
      } catch (error) {
        console.error(error)
        setError('Unable to load product details.')
      } finally {
        setLoading(false)
      }
    }

    fetchProductAndReviews()
  }, [id])

  async function handleReviewSubmit(event) {
    event.preventDefault()

    const token = localStorage.getItem('shopease_token')

    if (!token) {
      alert('Please login to submit a review.')
      navigate('/login')
      return
    }

    setSubmitting(true)
    setMessage('')

    try {
      const response = await fetch('http://localhost:5000/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          product_id: Number(id),
          rating,
          comment
        })
      })

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Review submission failed')
        return
      }

      setMessage('Review submitted successfully!')
      setComment('')
      setRating(5)

      const reviewResponse = await fetch(
        `http://localhost:5000/api/reviews/${id}`
      )

      const reviewData = await reviewResponse.json()
      setReviews(reviewData.reviews || [])
    } catch (error) {
      console.error(error)
      setMessage('Unable to submit review.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <p>Loading product...</p>
  if (error) return <p>{error}</p>
  if (!product) return <p>Product not found.</p>

  const availableStock = Number(product.stock ?? 0)
  const isOutOfStock = availableStock <= 0

  const stockLabel = isOutOfStock
    ? 'Out of Stock'
    : availableStock <= 5
      ? `Only ${availableStock} left in stock`
      : 'In Stock'

  const averageRating = reviews.length
    ? (
        reviews.reduce((total, review) => total + Number(review.rating), 0) /
        reviews.length
      ).toFixed(1)
    : '0.0'

  function handleAddToCart() {
    if (isOutOfStock) {
      alert('This product is currently out of stock!')
      return
    }

    addToCart(product)
    navigate('/cart')
  }

  return (
    <section className="product-details">
      <button className="back-btn" onClick={() => navigate('/')}>
        ← Back to Products
      </button>

      <div className="details-container">
        <div className="details-image">
          <img src={product.image || ''} alt={product.name} />
        </div>

        <div className="details-info">
          <p className="details-category">{product.category}</p>

          <h1>{product.name}</h1>

          <h2>
            ₹{Number(product.price).toLocaleString('en-IN')}
          </h2>

          <p className="details-description">
            {product.description || 'No description available.'}
          </p>

          <p className={`product-stock-status ${
            isOutOfStock
              ? 'out-of-stock'
              : availableStock <= 5
                ? 'low-stock'
                : 'in-stock'
          }`}>
            {stockLabel}
          </p>

          <button
            className="details-cart-btn"
            onClick={handleAddToCart}
            disabled={isOutOfStock}
          >
            {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
          </button>
        </div>
      </div>

      <div className="reviews-section">
        <h2>Customer Reviews</h2>

        <div className="average-rating">
          <h3>⭐ {averageRating} / 5</h3>
          <p>{reviews.length} customer reviews</p>
        </div>

        <form className="review-form" onSubmit={handleReviewSubmit}>
          <h3>Write a Review</h3>

          <label>Your Rating</label>

          <select
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
          >
            <option value={5}>5 Stars ⭐⭐⭐⭐⭐</option>
            <option value={4}>4 Stars ⭐⭐⭐⭐</option>
            <option value={3}>3 Stars ⭐⭐⭐</option>
            <option value={2}>2 Stars ⭐⭐</option>
            <option value={1}>1 Star ⭐</option>
          </select>

          <textarea
            placeholder="Write your experience..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows="4"
          />

          <button type="submit" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit Review'}
          </button>

          {message && <p>{message}</p>}
        </form>

        <div className="review-list">
          {reviews.length === 0 ? (
            <p>No reviews yet. Be the first to review!</p>
          ) : (
            reviews.map((review) => (
              <div className="review-card" key={review.id}>
                <h4>{review.user_name}</h4>

                <p className="review-stars">
                  {'⭐'.repeat(Number(review.rating))}
                </p>

                <p>{review.comment || 'No comment provided.'}</p>

                <small>
                  {new Date(review.created_at).toLocaleDateString()}
                </small>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  )
}

export default ProductDetails
