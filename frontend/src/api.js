// Capa de datos única. Con VITE_API_URL usa el contrato REST (openapi.yaml).
// Sin esa variable usa un repositorio demo en localStorage con la misma interfaz.

const API_URL = (import.meta.env.VITE_API_URL || '').trim().replace(/\/$/, '')
export const isDemo = !API_URL

const TOKEN_KEY = 'mercado-u-token'
const DB_KEY = 'mercado-u-demo-db-v1'

export class ApiError extends Error {
  constructor(status, payload = {}) {
    super(payload.message || 'No se pudo completar la operación.')
    this.name = 'ApiError'
    this.status = status
    this.code = payload.error || 'UNKNOWN'
    this.details = payload.details || []
  }
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Almacenamiento no disponible: la sesión vive solo en memoria.
  }
}

export function clearToken() {
  setToken('')
}

function fail(status, error, message, details) {
  throw new ApiError(status, { error, message, details })
}

async function request(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    fail(0, 'NETWORK_ERROR', 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.')
  }

  const text = await response.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }
  if (!response.ok) {
    fail(response.status, data?.error, data?.message || 'La solicitud no se pudo completar.', data?.details)
  }
  return data
}

// ---------------------------------------------------------------------------
// Repositorio demo
// ---------------------------------------------------------------------------

const CATEGORIES = [
  { id: 'comida', name: 'Comida', description: 'Platos, bebidas y repostería' },
  { id: 'utiles', name: 'Útiles', description: 'Cuadernos, libros y materiales' },
  { id: 'ropa', name: 'Ropa', description: 'Prendas y accesorios' },
  { id: 'tutorias', name: 'Tutorías', description: 'Ayuda académica entre estudiantes' },
]

function photo(label, color, icon) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420"><rect width="640" height="420" fill="${color}"/><circle cx="540" cy="70" r="120" fill="#ffffff" opacity="0.12"/><text x="320" y="205" text-anchor="middle" font-size="118">${icon}</text><text x="320" y="300" text-anchor="middle" font-family="sans-serif" font-size="34" font-weight="700" fill="#ffffff">${label}</text></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function seedDb() {
  return {
    users: [
      { id: 'u1', email: 'ana@universidad.edu', password: 'demo1234', displayName: 'Ana Pérez', whatsapp: '+52 555 100 1001', role: 'seller' },
      { id: 'u2', email: 'luis@universidad.edu', password: 'demo1234', displayName: 'Luis Gómez', whatsapp: '+52 555 100 1002', role: 'buyer' },
      { id: 'u3', email: 'carlos@universidad.edu', password: 'demo1234', displayName: 'Carlos Ruiz', whatsapp: '+52 555 100 1003', role: 'seller' },
      { id: 'u4', email: 'docente@universidad.edu', password: 'demo1234', displayName: 'Docente Medina', whatsapp: '+52 555 100 1004', role: 'admin' },
    ],
    products: [
      { id: 'p1', title: 'Pizza casera por porción', description: 'Pizza recién horneada, entrega en el campus. Disponible al mediodía.', price: 45, categoryId: 'comida', photos: [photo('Pizza', '#e2603f', '🍕')], status: 'available', sellerId: 'u1', createdAt: '2026-11-23T12:00:00.000Z' },
      { id: 'p2', title: 'Cuaderno universitario nuevo', description: 'Cuaderno de 100 hojas, sin usar. Ideal para el semestre.', price: 35, categoryId: 'utiles', photos: [], status: 'available', sellerId: 'u1', createdAt: '2026-11-22T10:30:00.000Z' },
      { id: 'p3', title: 'Hoodie universitario talla M', description: 'Hoodie azul en buen estado, usado dos veces.', price: 120, categoryId: 'ropa', photos: [photo('Hoodie', '#4f6d9c', '🧥'), photo('Detalle', '#314a73', '👕')], status: 'sold_out', sellerId: 'u3', createdAt: '2026-11-21T16:15:00.000Z' },
      { id: 'p4', title: 'Tutoría de cálculo diferencial', description: 'Ayuda con límites, derivadas y ejercicios del curso. Sesión de una hora.', price: 80, categoryId: 'tutorias', photos: [], status: 'available', sellerId: 'u3', createdAt: '2026-11-20T09:00:00.000Z' },
      { id: 'p5', title: 'Apuntes de biología celular', description: 'Apuntes completos con esquemas y resúmenes.', price: 50, categoryId: 'utiles', photos: [], status: 'hidden', sellerId: 'u3', createdAt: '2026-11-19T11:00:00.000Z' },
      { id: 'p6', title: 'Tacos de desayuno', description: 'Orden de tres tacos, preparados en casa. Entrega en facultad.', price: 60, categoryId: 'comida', photos: [photo('Tacos', '#c89135', '🌮')], status: 'available', sellerId: 'u1', createdAt: '2026-11-18T08:20:00.000Z' },
    ],
    reports: [
      { id: 'r1', productId: 'p3', reporterId: 'u2', reason: 'spam', details: 'El mismo producto aparece en varios grupos.', status: 'pending', createdAt: '2026-11-22T18:00:00.000Z' },
      { id: 'r2', productId: 'p5', reporterId: 'u2', reason: 'inappropriate', details: 'El material parece copiado sin permiso.', status: 'pending', createdAt: '2026-11-21T13:20:00.000Z' },
    ],
  }
}

function readDb() {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // Se regenera la base si el dato está corrupto.
  }
  const db = seedDb()
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db))
  } catch {
    // Modo memoria: los cambios no sobreviven al recargar.
  }
  return db
}

function writeDb(db) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db))
  } catch {
    // Cuota agotada: se conserva el estado en memoria durante la sesión.
  }
}

function publicUser(user) {
  if (!user) return null
  const { password: _password, ...safe } = user
  return safe
}

function demoCurrentUser(db) {
  const match = /^token\.simple\.(.+)\.demo$/.exec(getToken())
  return match ? db.users.find((user) => user.id === match[1]) || null : null
}

function requireUser(db) {
  const user = demoCurrentUser(db)
  if (!user) fail(401, 'UNAUTHORIZED', 'Inicia sesión para continuar.')
  return user
}

function requireAdmin(db) {
  const user = requireUser(db)
  if (user.role !== 'admin') fail(403, 'FORBIDDEN', 'Esta operación requiere el rol administrador/docente.')
  return user
}

function hydrate(product, db) {
  const seller = db.users.find((user) => user.id === product.sellerId)
  const category = CATEGORIES.find((item) => item.id === product.categoryId)
  return {
    ...product,
    categoryName: category?.name || product.categoryId,
    sellerDisplayName: seller?.displayName || 'Estudiante',
    sellerWhatsapp: seller?.whatsapp || '',
  }
}

function nextId(prefix, items) {
  const numbers = items.map((item) => Number(String(item.id).replace(/\D/g, '')) || 0)
  return `${prefix}${Math.max(0, ...numbers) + 1}`
}

const INSTITUTIONAL_EMAIL = /^[^@\s]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:edu|ac)(?:\.[a-z]{2})?$/i

function validateProductInput(input, partial = false) {
  const errors = []
  if (!partial || input.title !== undefined) {
    if (typeof input.title !== 'string' || !input.title.trim() || input.title.length > 120) errors.push('Título obligatorio (máximo 120 caracteres).')
  }
  if (!partial || input.description !== undefined) {
    if (typeof input.description !== 'string' || !input.description.trim() || input.description.length > 1000) errors.push('Descripción obligatoria (máximo 1000 caracteres).')
  }
  if (!partial || input.price !== undefined) {
    if (typeof input.price !== 'number' || !Number.isFinite(input.price) || input.price < 0) errors.push('Precio debe ser un número mayor o igual a cero.')
  }
  if (!partial || input.categoryId !== undefined) {
    if (!CATEGORIES.some((category) => category.id === input.categoryId)) errors.push('Selecciona una categoría válida.')
  }
  if (!partial || input.photos !== undefined) {
    if (!Array.isArray(input.photos) || input.photos.length > 3 || !input.photos.every((item) => typeof item === 'string' && item.trim().length > 0)) {
      errors.push('Máximo 3 fotos y cada una debe ser válida.')
    }
  }
  if (errors.length) fail(400, 'VALIDATION_ERROR', 'La solicitud contiene datos inválidos.', errors)
}

function authResponse(user) {
  return { user: publicUser(user), token: `token.simple.${user.id}.demo` }
}

// ---------------------------------------------------------------------------
// API pública con la misma interfaz en ambos modos
// ---------------------------------------------------------------------------

export const api = {
  getCategories() {
    return isDemo ? Promise.resolve({ items: CATEGORIES, total: CATEGORIES.length }) : request('/categories')
  },

  async login({ email, password }) {
    if (isDemo) {
      const db = readDb()
      const user = db.users.find((item) => item.email.toLowerCase() === String(email).trim().toLowerCase() && item.password === password)
      if (!user) fail(401, 'INVALID_CREDENTIALS', 'Correo o contraseña incorrectos.')
      return authResponse(user)
    }
    return request('/auth/login', { method: 'POST', body: { email, password } })
  },

  async register({ email, password, displayName, whatsapp }) {
    if (isDemo) {
      const errors = []
      if (!INSTITUTIONAL_EMAIL.test(String(email).trim())) errors.push('email debe ser un correo institucional válido (*.edu o *.edu.xx).')
      if (typeof password !== 'string' || password.length < 6) errors.push('password debe tener al menos 6 caracteres.')
      if (!String(displayName || '').trim()) errors.push('displayName es obligatorio.')
      if (!String(whatsapp || '').trim()) errors.push('whatsapp es obligatorio.')
      if (errors.length) fail(400, 'VALIDATION_ERROR', 'La solicitud contiene datos inválidos.', errors)
      const db = readDb()
      if (db.users.some((item) => item.email.toLowerCase() === email.trim().toLowerCase())) {
        fail(409, 'EMAIL_ALREADY_EXISTS', 'Ya existe una cuenta con ese correo institucional.')
      }
      const user = { id: nextId('u', db.users), email: email.trim().toLowerCase(), password, displayName: displayName.trim(), whatsapp: whatsapp.trim(), role: 'seller' }
      db.users.push(user)
      writeDb(db)
      return authResponse(user)
    }
    return request('/auth/register', { method: 'POST', body: { email, password, displayName, whatsapp } })
  },

  async getCatalog({ search = '', category = '', sort = 'recent' } = {}) {
    if (isDemo) {
      const db = readDb()
      const term = String(search).trim().toLowerCase()
      const items = db.products
        .filter((product) => product.status === 'available' || product.status === 'sold_out')
        .filter((product) => !category || product.categoryId === category)
        .filter((product) => !term || `${product.title} ${product.description}`.toLowerCase().includes(term))
        .sort((a, b) => (sort === 'price' ? a.price - b.price : b.createdAt.localeCompare(a.createdAt)))
        .map((product) => hydrate(product, db))
      return { items, total: items.length }
    }
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (category) params.set('category', category)
    if (sort) params.set('sort', sort)
    const query = params.toString()
    return request(`/catalog${query ? `?${query}` : ''}`)
  },

  async getProduct(id) {
    if (isDemo) {
      const db = readDb()
      const product = db.products.find((item) => item.id === id && item.status !== 'deleted')
      if (!product || product.status === 'hidden') fail(404, 'NOT_FOUND', 'La oferta no existe o no está disponible.')
      return hydrate(product, db)
    }
    return request(`/products/${encodeURIComponent(id)}`)
  },

  async createProduct(input) {
    validateProductInput(input)
    if (isDemo) {
      const db = readDb()
      const user = requireUser(db)
      const product = {
        id: nextId('p', db.products),
        title: input.title.trim(),
        description: input.description.trim(),
        price: Number(input.price),
        categoryId: input.categoryId,
        photos: input.photos || [],
        status: 'available',
        sellerId: user.id,
        createdAt: new Date().toISOString(),
      }
      db.products.push(product)
      writeDb(db)
      return hydrate(product, db)
    }
    return request('/products', { method: 'POST', body: input })
  },

  async updateProduct(id, input) {
    validateProductInput(input, true)
    if (isDemo) {
      const db = readDb()
      const user = requireUser(db)
      const product = db.products.find((item) => item.id === id && item.status !== 'deleted')
      if (!product || product.status === 'hidden') fail(404, 'NOT_FOUND', 'La oferta no existe o no está disponible.')
      if (product.sellerId !== user.id) fail(403, 'FORBIDDEN', 'Solo el vendedor dueño de la publicación puede editarla.')
      Object.assign(product, input)
      if (input.title) product.title = input.title.trim()
      if (input.description) product.description = input.description.trim()
      writeDb(db)
      return hydrate(product, db)
    }
    return request(`/products/${encodeURIComponent(id)}`, { method: 'PATCH', body: input })
  },

  async updateStatus(id, status) {
    if (!['available', 'sold_out'].includes(status)) fail(400, 'VALIDATION_ERROR', 'Estado no permitido.')
    if (isDemo) {
      const db = readDb()
      const user = requireUser(db)
      const product = db.products.find((item) => item.id === id && item.status !== 'deleted')
      if (!product || product.status === 'hidden') fail(404, 'NOT_FOUND', 'La oferta no existe o no está disponible.')
      if (product.sellerId !== user.id) fail(403, 'FORBIDDEN', 'Solo el vendedor dueño de la publicación puede cambiar su estado.')
      product.status = status
      writeDb(db)
      return hydrate(product, db)
    }
    return request(`/products/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: { status } })
  },

  async deleteProduct(id) {
    if (isDemo) {
      const db = readDb()
      const user = requireUser(db)
      const product = db.products.find((item) => item.id === id && item.status !== 'deleted')
      if (!product) fail(404, 'NOT_FOUND', 'La oferta no existe o no está disponible.')
      if (product.sellerId !== user.id) fail(403, 'FORBIDDEN', 'Solo el vendedor dueño de la publicación puede eliminarla.')
      product.status = 'deleted'
      writeDb(db)
      return null
    }
    return request(`/products/${encodeURIComponent(id)}`, { method: 'DELETE' })
  },

  async getMyProducts() {
    if (isDemo) {
      const db = readDb()
      const user = requireUser(db)
      const items = db.products
        .filter((product) => product.sellerId === user.id && product.status !== 'deleted')
        .map((product) => hydrate(product, db))
      return { items, total: items.length }
    }
    return request('/me/products')
  },

  async createReport({ productId, reason, details = '' }) {
    if (!['spam', 'inappropriate', 'other'].includes(reason)) fail(400, 'VALIDATION_ERROR', 'Selecciona un motivo válido.')
    if (isDemo) {
      const db = readDb()
      const user = requireUser(db)
      const product = db.products.find((item) => item.id === productId && item.status !== 'deleted' && item.status !== 'hidden')
      if (!product) fail(400, 'VALIDATION_ERROR', 'La oferta ya no está disponible para reportar.')
      const report = { id: nextId('r', db.reports), productId, reporterId: user.id, reason, details: String(details).slice(0, 500), status: 'pending', createdAt: new Date().toISOString() }
      db.reports.push(report)
      writeDb(db)
      return report
    }
    return request('/reports', { method: 'POST', body: { productId, reason, details } })
  },

  async getAdminReports() {
    if (isDemo) {
      const db = readDb()
      requireAdmin(db)
      const items = [...db.reports].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      return { items, total: items.length }
    }
    return request('/admin/reports')
  },

  async resolveReport(id, status) {
    if (!['resolved', 'dismissed'].includes(status)) fail(400, 'VALIDATION_ERROR', 'Resolución no válida.')
    if (isDemo) {
      const db = readDb()
      requireAdmin(db)
      const report = db.reports.find((item) => item.id === id)
      if (!report) fail(404, 'NOT_FOUND', 'El reporte no existe.')
      report.status = status
      writeDb(db)
      return report
    }
    return request(`/admin/reports/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status } })
  },

  // Lista para moderación: en modo demo incluye ocultas; con API usa el catálogo público.
  async adminListProducts() {
    if (isDemo) {
      const db = readDb()
      requireAdmin(db)
      const items = db.products.filter((product) => product.status !== 'deleted').map((product) => hydrate(product, db))
      return { items, total: items.length }
    }
    return this.getCatalog({ sort: 'recent' })
  },

  async moderateProduct(id, status) {
    if (!['hidden', 'available'].includes(status)) fail(400, 'VALIDATION_ERROR', 'Estado de moderación no válido.')
    if (isDemo) {
      const db = readDb()
      requireAdmin(db)
      const product = db.products.find((item) => item.id === id && item.status !== 'deleted')
      if (!product) fail(404, 'NOT_FOUND', 'La publicación no existe o está eliminada.')
      product.status = status
      writeDb(db)
      return hydrate(product, db)
    }
    return request(`/admin/products/${encodeURIComponent(id)}/moderation`, { method: 'PATCH', body: { status } })
  },

  // No existe endpoint de perfil en el contrato: en modo demo se guarda en la
  // base local; con API se mantiene solo en la sesión del dispositivo.
  async updateProfile({ displayName, whatsapp }) {
    if (isDemo) {
      const db = readDb()
      const user = requireUser(db)
      if (!String(displayName || '').trim() || !String(whatsapp || '').trim()) fail(400, 'VALIDATION_ERROR', 'Nombre y WhatsApp son obligatorios.')
      user.displayName = displayName.trim()
      user.whatsapp = whatsapp.trim()
      writeDb(db)
      return publicUser(user)
    }
    return { displayName: String(displayName).trim(), whatsapp: String(whatsapp).trim() }
  },
}

export const DEMO_ACCOUNTS = [
  { label: 'Vendedora', email: 'ana@universidad.edu' },
  { label: 'Comprador', email: 'luis@universidad.edu' },
  { label: 'Administrador', email: 'docente@universidad.edu' },
]
