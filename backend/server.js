
const express = require('express')
const cors = require('cors')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const dotenv = require('dotenv')
const multer = require('multer')
const path = require('path')
const fs = require('fs')

dotenv.config()

const db = require('./db')
const app = express()

// ===============================
// IMAGE UPLOAD SETUP
// ===============================

const uploadFolder = path.join(__dirname, 'uploads')

if (!fs.existsSync(uploadFolder)) {
  fs.mkdirSync(uploadFolder, { recursive: true })
}

app.use('/uploads', express.static(uploadFolder))

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadFolder)
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + path.extname(file.originalname)
    cb(null, uniqueName)
  }
})

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true)
    } else {
      cb(new Error('Only image files are allowed'))
    }
  }
})

app.use(cors())
app.use(express.json())

const PORT = process.env.PORT || 5000
const JWT_SECRET = process.env.JWT_SECRET

// ===============================
// HOME ROUTE
// ===============================

app.get('/', (req, res) => {
  res.send('ShopEase Backend is Running!')
})

// ===============================
// DATABASE TEST
// ===============================

app.get('/api/test-db', async (req, res) => {
  try {
    const [result] = await db.query('SELECT 1 AS connected')

    res.json({
      message: 'Database connected successfully',
      result
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      message: 'Database connection failed'
    })
  }
})

// ===============================
// AUTHENTICATION MIDDLEWARE
// ===============================

const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Access denied. Please login.'
      })
    }

    const token = authHeader.split(' ')[1]
    const decoded = jwt.verify(token, JWT_SECRET)

    req.user = decoded
    next()
  } catch (error) {
    return res.status(401).json({
      message: 'Invalid or expired token'
    })
  }
}

// ===============================
// ADMIN AUTHORIZATION
// ===============================

const verifyAdmin = async (req, res, next) => {
  try {
    const [users] = await db.query(
      'SELECT role FROM users WHERE id = ?',
      [req.user.id]
    )

    if (users.length === 0 || users[0].role !== 'admin') {
      return res.status(403).json({
        message: 'Access denied. Admin only.'
      })
    }

    next()
  } catch (error) {
    console.error('Admin verification error:', error)

    res.status(500).json({
      message: 'Admin verification failed'
    })
  }
}

// ===============================
// ADMIN: UPLOAD PRODUCT IMAGE
// ===============================

app.post(
  '/api/admin/upload-image',
  verifyToken,
  verifyAdmin,
  (req, res, next) => {
    upload.single('image')(req, res, (error) => {
      if (error) {
        return res.status(400).json({
          message: error.message || 'Image upload failed'
        })
      }
      next()
    })
  },
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        message: 'Please select an image'
      })
    }

    const imageUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`

    res.status(200).json({
      message: 'Image uploaded successfully',
      imageUrl
    })
  }
)

// ===============================
// GET ALL PRODUCTS
// ===============================

app.get('/api/products', async (req, res) => {
  try {
    const [products] = await db.query(
      'SELECT * FROM products ORDER BY id DESC'
    )

    res.json(products)
  } catch (error) {
    console.error(error)
    res.status(500).json({
      message: 'Failed to fetch products'
    })
  }
})

// ===============================
// ADMIN: ADD PRODUCT
// ===============================

app.post(
  '/api/admin/products',
  verifyToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const {
        name,
        category,
        price,
        image,
        description,
        stock
      } = req.body

      const productPrice = Number(price)
      const productStock = stock === undefined ? 10 : Number(stock)

      if (!name || !name.trim() || price === undefined || price === '') {
        return res.status(400).json({
          message: 'Product name and price are required'
        })
      }

      if (!Number.isFinite(productPrice) || productPrice <= 0) {
        return res.status(400).json({
          message: 'Enter a valid product price'
        })
      }

      if (!Number.isInteger(productStock) || productStock < 0) {
        return res.status(400).json({
          message: 'Stock must be a valid non-negative number'
        })
      }

      const [result] = await db.query(
        `INSERT INTO products
         (name, category, price, image, description, stock)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          name.trim(),
          category?.trim() || 'General',
          productPrice,
          image?.trim() || '',
          description?.trim() || '',
          productStock
        ]
      )

      const [products] = await db.query(
        'SELECT * FROM products WHERE id = ?',
        [result.insertId]
      )

      res.status(201).json({
        message: 'Product added successfully',
        product: products[0]
      })
    } catch (error) {
      console.error('Add product error:', error)

      res.status(500).json({
        message: 'Failed to add product'
      })
    }
  }
)

// ===============================
// ADMIN: UPDATE PRODUCT
// ===============================

app.put(
  '/api/admin/products/:id',
  verifyToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const productId = Number(req.params.id)

      const {
        name,
        category,
        price,
        image,
        description,
        stock
      } = req.body

      const productPrice = Number(price)

      if (!Number.isInteger(productId) || productId <= 0) {
        return res.status(400).json({
          message: 'Invalid product ID'
        })
      }

      if (!name || !name.trim() || price === undefined || price === '') {
        return res.status(400).json({
          message: 'Product name and price are required'
        })
      }

      if (!Number.isFinite(productPrice) || productPrice <= 0) {
        return res.status(400).json({
          message: 'Enter a valid product price'
        })
      }

      if (
        stock !== undefined &&
        (!Number.isInteger(Number(stock)) || Number(stock) < 0)
      ) {
        return res.status(400).json({
          message: 'Stock must be a valid non-negative number'
        })
      }

      const [existingProducts] = await db.query(
        'SELECT id FROM products WHERE id = ?',
        [productId]
      )

      if (existingProducts.length === 0) {
        return res.status(404).json({
          message: 'Product not found'
        })
      }

      await db.query(
        `UPDATE products
         SET name = ?, category = ?, price = ?, image = ?,
             description = ?, stock = COALESCE(?, stock)
         WHERE id = ?`,
        [
          name.trim(),
          category?.trim() || 'General',
          productPrice,
          image?.trim() || '',
          description?.trim() || '',
          stock === undefined ? null : Number(stock),
          productId
        ]
      )

      const [products] = await db.query(
        'SELECT * FROM products WHERE id = ?',
        [productId]
      )

      res.json({
        message: 'Product updated successfully',
        product: products[0]
      })
    } catch (error) {
      console.error('Update product error:', error)

      res.status(500).json({
        message: 'Failed to update product'
      })
    }
  }
)

// ===============================
// ADMIN: DELETE PRODUCT
// ===============================

app.delete(
  '/api/admin/products/:id',
  verifyToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const productId = Number(req.params.id)

      if (!Number.isInteger(productId) || productId <= 0) {
        return res.status(400).json({
          message: 'Invalid product ID'
        })
      }

      const [products] = await db.query(
        'SELECT id FROM products WHERE id = ?',
        [productId]
      )

      if (products.length === 0) {
        return res.status(404).json({
          message: 'Product not found'
        })
      }

      const [orderItems] = await db.query(
        'SELECT id FROM order_items WHERE product_id = ? LIMIT 1',
        [productId]
      )

      if (orderItems.length > 0) {
        return res.status(409).json({
          message: 'This product belongs to an existing order and cannot be deleted'
        })
      }

      await db.query(
        'DELETE FROM products WHERE id = ?',
        [productId]
      )

      res.json({
        message: 'Product deleted successfully',
        productId
      })
    } catch (error) {
      console.error('Delete product error:', error)

      res.status(500).json({
        message: 'Failed to delete product'
      })
    }
  }
)

// ===============================
// USER REGISTER
// ===============================

app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password } = req.body

    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'All fields are required'
      })
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: 'Password must contain at least 6 characters'
      })
    }

    const [existingUser] = await db.query(
      'SELECT id FROM users WHERE email = ?',
      [email]
    )

    if (existingUser.length > 0) {
      return res.status(409).json({
        message: 'Email already registered'
      })
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    await db.query(
      `INSERT INTO users (name, email, password, role)
       VALUES (?, ?, ?, 'user')`,
      [name, email, hashedPassword]
    )

    res.status(201).json({
      message: 'Registration successful'
    })
  } catch (error) {
    console.error('Register error:', error)
    res.status(500).json({
      message: 'Registration failed'
    })
  }
})

// ===============================
// USER LOGIN
// ===============================

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and password are required'
      })
    }

    const [users] = await db.query(
      'SELECT * FROM users WHERE email = ?',
      [email]
    )

    if (users.length === 0) {
      return res.status(401).json({
        message: 'Invalid email or password'
      })
    }

    const user = users[0]

    const isMatch = await bcrypt.compare(password, user.password)

    if (!isMatch) {
      return res.status(401).json({
        message: 'Invalid email or password'
      })
    }

    const userRole = user.role || 'user'

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: userRole
      },
      JWT_SECRET,
      { expiresIn: '1d' }
    )

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: userRole
      }
    })
  } catch (error) {
    console.error('Login error:', error)
    res.status(500).json({
      message: 'Login failed'
    })
  }
})

// ===============================
// GET USER PROFILE
// ===============================

app.get('/api/profile', verifyToken, async (req, res) => {
  try {
    const [users] = await db.query(
      'SELECT id, name, email, role FROM users WHERE id = ?',
      [req.user.id]
    )

    if (users.length === 0) {
      return res.status(404).json({
        message: 'User not found'
      })
    }

    res.json(users[0])
  } catch (error) {
    console.error('Get profile error:', error)
    res.status(500).json({
      message: 'Failed to fetch profile'
    })
  }
})

// ===============================
// UPDATE USER PROFILE
// ===============================

app.put('/api/profile', verifyToken, async (req, res) => {
  try {
    const { name, email } = req.body

    if (!name || !email) {
      return res.status(400).json({
        message: 'Name and email are required'
      })
    }

    const [existingUser] = await db.query(
      'SELECT id FROM users WHERE email = ? AND id != ?',
      [email, req.user.id]
    )

    if (existingUser.length > 0) {
      return res.status(409).json({
        message: 'Email already exists'
      })
    }

    await db.query(
      'UPDATE users SET name = ?, email = ? WHERE id = ?',
      [name, email, req.user.id]
    )

    const [users] = await db.query(
      'SELECT role FROM users WHERE id = ?',
      [req.user.id]
    )

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: req.user.id,
        name,
        email,
        role: users[0].role
      }
    })
  } catch (error) {
    console.error('Update profile error:', error)
    res.status(500).json({
      message: 'Profile update failed'
    })
  }
})

// ===============================
// CHANGE PASSWORD
// ===============================

app.put('/api/change-password', verifyToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: 'All fields are required'
      })
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        message: 'New password must contain at least 6 characters'
      })
    }

    const [users] = await db.query(
      'SELECT password FROM users WHERE id = ?',
      [req.user.id]
    )

    if (users.length === 0) {
      return res.status(404).json({
        message: 'User not found'
      })
    }

    const isMatch = await bcrypt.compare(
      currentPassword,
      users[0].password
    )

    if (!isMatch) {
      return res.status(400).json({
        message: 'Current password is incorrect'
      })
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10)

    await db.query(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedPassword, req.user.id]
    )

    res.json({
      message: 'Password changed successfully'
    })
  } catch (error) {
    console.error('Change password error:', error)
    res.status(500).json({
      message: 'Password change failed'
    })
  }
})

// ===============================
// PLACE ORDER WITH STOCK CHECK
// ===============================

app.post('/api/orders', verifyToken, async (req, res) => {
  let connection

  try {
    const { customer, items, paymentMethod } = req.body

    if (
      !customer ||
      !customer.name ||
      !customer.email ||
      !customer.phone ||
      !customer.address ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return res.status(400).json({
        message: 'Please provide valid customer and order details'
      })
    }

    connection = await db.getConnection()
    await connection.beginTransaction()

    let totalAmount = 0
    const verifiedItems = []

    // Combine duplicate product IDs in the cart
    const quantityMap = new Map()

    for (const item of items) {
      const productId = Number(item.product_id || item.id)
      const quantity = Number(item.quantity)

      if (
        !Number.isInteger(productId) ||
        productId <= 0 ||
        !Number.isInteger(quantity) ||
        quantity <= 0
      ) {
        const error = new Error('Invalid order item')
        error.statusCode = 400
        throw error
      }

      quantityMap.set(
        productId,
        (quantityMap.get(productId) || 0) + quantity
      )
    }

    // Lock and validate every product before creating the order
    for (const [productId, quantity] of quantityMap.entries()) {
      const [products] = await connection.query(
        'SELECT * FROM products WHERE id = ? FOR UPDATE',
        [productId]
      )

      if (products.length === 0) {
        const error = new Error('Product not found')
        error.statusCode = 404
        throw error
      }

      const product = products[0]
      const availableStock = Number(product.stock)

      if (!Number.isInteger(availableStock) || availableStock < 0) {
        const error = new Error(
          `Invalid stock information for ${product.name}`
        )
        error.statusCode = 500
        throw error
      }

      if (availableStock < quantity) {
        const error = new Error(
          `Insufficient stock for ${product.name}. Available stock: ${availableStock}`
        )
        error.statusCode = 400
        throw error
      }

      const price = Number(product.price)

      totalAmount += price * quantity

      verifiedItems.push({
        productId: product.id,
        productName: product.name,
        quantity,
        price
      })
    }

    // Create order only after all products pass stock validation
    const [orderResult] = await connection.query(
      `INSERT INTO orders
      (user_id, customer_name, email, phone, address, city, pincode,
       total_amount, payment_method)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        customer.name,
        customer.email,
        customer.phone,
        customer.address,
        customer.city || '',
        customer.pincode || '',
        totalAmount,
        paymentMethod || 'COD'
      ]
    )

    const orderId = orderResult.insertId

    for (const item of verifiedItems) {
      await connection.query(
        `INSERT INTO order_items
        (order_id, product_id, product_name, quantity, price)
        VALUES (?, ?, ?, ?, ?)`,
        [
          orderId,
          item.productId,
          item.productName,
          item.quantity,
          item.price
        ]
      )

      // Reduce stock safely inside the same transaction
      const [updateResult] = await connection.query(
        `UPDATE products
         SET stock = stock - ?
         WHERE id = ? AND stock >= ?`,
        [
          item.quantity,
          item.productId,
          item.quantity
        ]
      )

      if (updateResult.affectedRows !== 1) {
        const error = new Error(
          `Stock update failed for ${item.productName}`
        )
        error.statusCode = 409
        throw error
      }
    }

    await connection.commit()

    res.status(201).json({
      message: 'Order placed successfully',
      orderId,
      totalAmount
    })
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback()
      } catch (rollbackError) {
        console.error('Order rollback error:', rollbackError)
      }
    }

    console.error('Order error:', error)

    res.status(error.statusCode || 500).json({
      message: error.message || 'Order placement failed'
    })
  } finally {
    if (connection) {
      connection.release()
    }
  }
})

// ===============================
// GET MY ORDERS
// ===============================

app.get('/api/my-orders', verifyToken, async (req, res) => {
  try {
    const [orders] = await db.query(
      'SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC',
      [req.user.id]
    )

    for (const order of orders) {
      const [items] = await db.query(
        'SELECT * FROM order_items WHERE order_id = ?',
        [order.id]
      )

      order.items = items
    }

    res.json(orders)
  } catch (error) {
    console.error('My orders error:', error)
    res.status(500).json({
      message: 'Failed to fetch orders'
    })
  }
})

// ===============================
// TRACK ORDER
// ===============================

app.get('/api/track-order/:orderId', verifyToken, async (req, res) => {
  try {
    const orderId = Number(req.params.orderId)

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        message: 'Invalid order ID'
      })
    }

    const [orders] = await db.query(
      `SELECT id, customer_name, total_amount, payment_method,
              order_status, created_at
       FROM orders
       WHERE id = ? AND user_id = ?`,
      [orderId, req.user.id]
    )

    if (orders.length === 0) {
      return res.status(404).json({
        message: 'Order not found'
      })
    }

    res.json(orders[0])
  } catch (error) {
    console.error('Track order error:', error)
    res.status(500).json({
      message: 'Failed to track order'
    })
  }
})

// ===============================
// ADD PRODUCT REVIEW
// ===============================

app.post('/api/reviews', verifyToken, async (req, res) => {
  try {
    const { product_id, rating, comment } = req.body

    const productId = Number(product_id)
    const reviewRating = Number(rating)

    if (
      !Number.isInteger(productId) ||
      productId <= 0 ||
      !Number.isInteger(reviewRating) ||
      reviewRating < 1 ||
      reviewRating > 5
    ) {
      return res.status(400).json({
        message: 'Please provide a valid product and rating'
      })
    }

    const [products] = await db.query(
      'SELECT id FROM products WHERE id = ?',
      [productId]
    )

    if (products.length === 0) {
      return res.status(404).json({
        message: 'Product not found'
      })
    }

    await db.query(
      `INSERT INTO reviews (product_id, user_id, rating, comment)
       VALUES (?, ?, ?, ?)`,
      [productId, req.user.id, reviewRating, comment || '']
    )

    res.status(201).json({
      message: 'Review submitted successfully'
    })
  } catch (error) {
    console.error('Review error:', error)
    res.status(500).json({
      message: 'Failed to submit review'
    })
  }
})

// ===============================
// GET PRODUCT REVIEWS
// ===============================

app.get('/api/reviews/:productId', async (req, res) => {
  try {
    const productId = Number(req.params.productId)

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({
        message: 'Invalid product ID'
      })
    }

    const [reviews] = await db.query(
      `SELECT reviews.id, reviews.rating, reviews.comment,
              reviews.created_at, users.name AS user_name
       FROM reviews
       JOIN users ON reviews.user_id = users.id
       WHERE reviews.product_id = ?
       ORDER BY reviews.id DESC`,
      [productId]
    )

    res.json(reviews)
  } catch (error) {
    console.error('Get reviews error:', error)
    res.status(500).json({
      message: 'Failed to fetch reviews'
    })
  }
})

// ===============================
// ADMIN DASHBOARD STATISTICS
// ===============================

app.get(
  '/api/admin/dashboard',
  verifyToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const [productCount] = await db.query(
        'SELECT COUNT(*) AS totalProducts FROM products'
      )

      const [orderCount] = await db.query(
        'SELECT COUNT(*) AS totalOrders FROM orders'
      )

      const [userCount] = await db.query(
        "SELECT COUNT(*) AS totalUsers FROM users WHERE role = 'user'"
      )

      const [revenue] = await db.query(
        'SELECT COALESCE(SUM(total_amount), 0) AS totalRevenue FROM orders'
      )

      const [stockSummary] = await db.query(
        `SELECT
          COALESCE(SUM(stock), 0) AS totalStock,
          COALESCE(SUM(CASE WHEN stock <= 5 THEN 1 ELSE 0 END), 0) AS lowStockProducts,
          COALESCE(SUM(CASE WHEN stock = 0 THEN 1 ELSE 0 END), 0) AS outOfStockProducts
         FROM products`
      )

      res.json({
        totalProducts: productCount[0].totalProducts,
        totalOrders: orderCount[0].totalOrders,
        totalUsers: userCount[0].totalUsers,
        totalRevenue: revenue[0].totalRevenue,
        totalStock: stockSummary[0].totalStock,
        lowStockProducts: stockSummary[0].lowStockProducts,
        outOfStockProducts: stockSummary[0].outOfStockProducts
      })
    } catch (error) {
      console.error('Admin dashboard error:', error)
      res.status(500).json({
        message: 'Failed to fetch admin dashboard'
      })
    }
  }
)

// ===============================
// ADMIN: GET ALL ORDERS
// ===============================

app.get(
  '/api/admin/orders',
  verifyToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const [orders] = await db.query(
        `SELECT orders.*, users.name AS user_name
         FROM orders
         LEFT JOIN users ON orders.user_id = users.id
         ORDER BY orders.id DESC`
      )

      res.json(orders)
    } catch (error) {
      console.error('Admin orders error:', error)
      res.status(500).json({
        message: 'Failed to fetch all orders'
      })
    }
  }
)

// ===============================
// ADMIN: UPDATE ORDER STATUS
// ===============================

app.put(
  '/api/admin/orders/:orderId/status',
  verifyToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const orderId = Number(req.params.orderId)
      const { status } = req.body

      const allowedStatuses = [
        'Order Placed',
        'Processing',
        'Shipped',
        'Out for Delivery',
        'Delivered',
        'Cancelled'
      ]

      if (!Number.isInteger(orderId) || orderId <= 0) {
        return res.status(400).json({
          message: 'Invalid order ID'
        })
      }

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          message: 'Invalid order status'
        })
      }

      const [orders] = await db.query(
        'SELECT id FROM orders WHERE id = ?',
        [orderId]
      )

      if (orders.length === 0) {
        return res.status(404).json({
          message: 'Order not found'
        })
      }

      await db.query(
        'UPDATE orders SET order_status = ? WHERE id = ?',
        [status, orderId]
      )

      res.json({
        message: 'Order status updated successfully',
        orderId,
        status
      })
    } catch (error) {
      console.error('Update order status error:', error)

      res.status(500).json({
        message: 'Failed to update order status'
      })
    }
  }
)

// ===============================
// SERVER START
// ===============================

app.listen(PORT, () => {
  console.log(`ShopEase server running on http://localhost:${PORT}`)
})
