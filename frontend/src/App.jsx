import React, { createContext, useContext, useEffect, useState } from 'react'
import { api, clearToken, DEMO_ACCOUNTS, isDemo, setToken } from './api.js'

const SESSION_KEY = 'mercado-u-session'
const AppContext = createContext(null)

const money = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 })
const CATEGORY_FALLBACK = [
  { id: 'comida', name: 'Comida' },
  { id: 'utiles', name: 'Útiles' },
  { id: 'ropa', name: 'Ropa' },
  { id: 'tutorias', name: 'Tutorías' },
]
const REASONS = { spam: 'Spam o publicación repetida', inappropriate: 'Contenido inapropiado', other: 'Otro motivo' }

function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const user = JSON.parse(raw)
    return user && user.id ? user : null
  } catch {
    return null
  }
}

function useHashRoute() {
  const [path, setPath] = useState(() => window.location.hash.replace(/^#/, '') || '/')
  useEffect(() => {
    const onChange = () => setPath(window.location.hash.replace(/^#/, '') || '/')
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return path
}

function navigate(path) {
  if (window.location.hash !== `#${path}`) window.location.hash = path
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function useApp() {
  return useContext(AppContext)
}

export default function App() {
  const path = useHashRoute()
  const [user, setUser] = useState(loadSession)
  const [toast, setToast] = useState('')
  const [categories, setCategories] = useState(CATEGORY_FALLBACK)

  useEffect(() => {
    api.getCategories()
      .then((result) => {
        if (result?.items?.length) setCategories(result.items)
      })
      .catch(() => {})
  }, [])

  function signIn({ user: nextUser, token }) {
    setToken(token)
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(nextUser))
    } catch {
      // Sesión en memoria si no hay almacenamiento disponible.
    }
    setUser(nextUser)
  }

  function signOut() {
    clearToken()
    try {
      localStorage.removeItem(SESSION_KEY)
    } catch {
      // Nada que limpiar.
    }
    setUser(null)
    navigate('/catalogo')
  }

  function showError(error) {
    const message = typeof error === 'string' ? error : error?.message || 'No se pudo completar la operación.'
    setToast(message)
    if (error?.status === 401) {
      clearToken()
      try {
        localStorage.removeItem(SESSION_KEY)
      } catch {
        // Nada que limpiar.
      }
      setUser(null)
    }
  }

  const ctx = { path, user, setUser, signIn, signOut, showError, categories, toast, setToast }
  const [first, second] = path.split('/').filter(Boolean)

  let screen
  if (!first || first === 'acceso') screen = <AccessScreen />
  else if (first === 'registro') screen = <AuthScreen mode="register" />
  else if (first === 'login') screen = <AuthScreen mode="login" />
  else if (first === 'catalogo') screen = <CatalogScreen />
  else if (first === 'oferta') screen = <DetailScreen id={second} />
  else if (first === 'publicar') screen = <RequireAuth><ProductFormScreen /></RequireAuth>
  else if (first === 'editar') screen = <RequireAuth><ProductFormScreen id={second} /></RequireAuth>
  else if (first === 'perfil') screen = <RequireAuth><ProfileScreen /></RequireAuth>
  else if (first === 'admin') screen = <RequireAuth admin><AdminScreen /></RequireAuth>
  else screen = <NotFoundScreen />

  return (
    <AppContext.Provider value={ctx}>
      <div className="app-shell">
        <Header />
        {isDemo && (
          <div className="demo-strip" role="note">
            <strong>Modo demo</strong> · Datos ficticios guardados en este navegador. Sin backend desplegado.
          </div>
        )}
        <main className="main-content">{screen}</main>
        <Footer />
        {toast && (
          <div className="toast" role="alert">
            <span>{toast}</span>
            <button type="button" className="icon-button" onClick={() => setToast('')} aria-label="Cerrar aviso">×</button>
          </div>
        )}
      </div>
    </AppContext.Provider>
  )
}

function Header() {
  const { user, signOut } = useApp()
  return (
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href="#/">
          <span className="brand-mark" aria-hidden="true">MU</span>
          <span>Mercado<span className="brand-accent">U</span></span>
        </a>
        <nav className="main-nav" aria-label="Navegación principal">
          <a href="#/catalogo">Catálogo</a>
          {user && <a href="#/publicar">Publicar</a>}
          {user && <a href="#/perfil">Mi perfil</a>}
          {user?.role === 'admin' && <a href="#/admin">Admin</a>}
          {!user && <a href="#/login">Entrar</a>}
          {user && <button type="button" className="link-button" onClick={signOut}>Salir</button>}
        </nav>
      </div>
      {user && (
        <div className="user-line">
          <span className={`role-chip role-${user.role}`}>{roleLabel(user.role)}</span>
          <span>{user.displayName}</span>
        </div>
      )}
    </header>
  )
}

function Footer() {
  return (
    <footer className="site-footer">
      <span>Mercado U · Proyecto universitario</span>
      <span>{isDemo ? 'Modo demo activo' : 'Conectado a API'} · Español · Mobile-first</span>
    </footer>
  )
}

function roleLabel(role) {
  return { buyer: 'Comprador', seller: 'Vendedor', admin: 'Administrador' }[role] || role
}

function statusLabel(status) {
  return { available: 'Disponible', sold_out: 'Agotada', hidden: 'Oculta', deleted: 'Eliminada', pending: 'Pendiente', resolved: 'Resuelta', dismissed: 'Descartada' }[status] || status
}

function Screen({ title, subtitle, children, actions }) {
  return (
    <section className="screen">
      <div className="screen-heading">
        <div>
          <h1>{title}</h1>
          {subtitle && <p className="muted">{subtitle}</p>}
        </div>
        {actions && <div className="heading-actions">{actions}</div>}
      </div>
      {children}
    </section>
  )
}

function Banner({ kind = 'info', children }) {
  return <div className={`banner banner-${kind}`} role="status">{children}</div>
}

function Field({ label, hint, error, children }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
      {error && <span className="field-error">{error}</span>}
    </label>
  )
}

function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{statusLabel(status)}</span>
}

function Photo({ src, alt, className = '' }) {
  if (src) return <img className={className} src={src} alt={alt} loading="lazy" />
  return <div className={`photo-placeholder ${className}`} role="img" aria-label="Sin foto">Sin foto</div>
}

function ProductCard({ product }) {
  return (
    <a className="product-card" href={`#/oferta/${product.id}`}>
      <Photo src={product.photos?.[0]} alt={product.title} className="card-photo" />
      <div className="card-body">
        <div className="card-title-row">
          <h3>{product.title}</h3>
          <StatusBadge status={product.status} />
        </div>
        <p className="card-price">{money.format(product.price)}</p>
        <p className="card-meta">{product.categoryName || product.categoryId} · {product.sellerDisplayName}</p>
      </div>
    </a>
  )
}

function EmptyState({ icon = '◇', title, text, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon" aria-hidden="true">{icon}</div>
      <h2>{title}</h2>
      <p className="muted">{text}</p>
      {action}
    </div>
  )
}

function RequireAuth({ admin = false, children }) {
  const { user } = useApp()
  if (!user) {
    return (
      <Screen title="Necesitas iniciar sesión" subtitle="Esta sección es solo para cuentas registradas.">
        <EmptyState
          icon="🔒"
          title="Acceso requerido"
          text="Entra con tu correo institucional para continuar."
          action={<a className="button button-primary" href="#/login">Iniciar sesión</a>}
        />
      </Screen>
    )
  }
  if (admin && user.role !== 'admin') {
    return (
      <Screen title="Panel de administración" subtitle="Acceso restringido.">
        <Banner kind="warning">Tu cuenta no tiene permisos de administrador/docente.</Banner>
        <a className="button button-ghost" href="#/catalogo">Volver al catálogo</a>
      </Screen>
    )
  }
  return children
}

function AccessScreen() {
  const { user } = useApp()
  return (
    <section className="access-screen">
      <div className="hero">
        <span className="eyebrow">Hecho para estudiantes</span>
        <h1>Descubre qué venden los estudiantes de tu universidad</h1>
        <p className="hero-copy">Publica lo que ya no usas, encuentra lo que necesitas y contacta directamente por WhatsApp. Sin grupos interminables ni preguntas por los pasillos.</p>
        <div className="hero-actions">
          <a className="button button-primary" href="#/catalogo">Explorar catálogo</a>
          {user ? <a className="button button-ghost" href="#/publicar">Publicar oferta</a> : <a className="button button-ghost" href="#/registro">Crear cuenta</a>}
        </div>
      </div>
      <div className="steps-grid">
        <article className="step-card"><span>01</span><h2>Publica</h2><p>Título, precio, categoría y una foto opcional.</p></article>
        <article className="step-card"><span>02</span><h2>Encuentra</h2><p>Busca por título y filtra por categoría.</p></article>
        <article className="step-card"><span>03</span><h2>Contacta</h2><p>Habla con quien vende por WhatsApp.</p></article>
      </div>
      {isDemo && (
        <div className="card demo-card">
          <h2>Cuentas de prueba (modo demo)</h2>
          <p className="muted">Contraseña para todas: <code>demo1234</code>. Puedes explorar sin iniciar sesión; entra para publicar o administrar.</p>
          <ul className="demo-accounts">
            {DEMO_ACCOUNTS.map((account) => (
              <li key={account.email}><strong>{account.label}</strong><code>{account.email}</code></li>
            ))}
          </ul>
          <a className="button button-ghost" href="#/login">Ir a iniciar sesión</a>
        </div>
      )}
    </section>
  )
}

function AuthScreen({ mode }) {
  const { signIn, showError } = useApp()
  const isRegister = mode === 'register'
  const [form, setForm] = useState({ email: '', password: '', displayName: '', whatsapp: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const result = isRegister ? await api.register(form) : await api.login({ email: form.email, password: form.password })
      signIn(result)
      navigate('/catalogo')
    } catch (failure) {
      setError(failure.message || 'No se pudo completar la operación.')
      showError(failure)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen title={isRegister ? 'Crear cuenta' : 'Iniciar sesión'} subtitle={isRegister ? 'Usa tu correo institucional para vender y publicar.' : 'Entra con tu correo institucional.'}>
      <form className="card form-card" onSubmit={submit}>
        {error && <Banner kind="error">{error}</Banner>}
        {isRegister && (
          <>
            <Field label="Nombre visible">
              <input value={form.displayName} onChange={(event) => update('displayName', event.target.value)} maxLength={80} placeholder="Ana Pérez" required />
            </Field>
            <Field label="WhatsApp de contacto">
              <input value={form.whatsapp} onChange={(event) => update('whatsapp', event.target.value)} maxLength={40} placeholder="+52 555 100 1001" required />
            </Field>
          </>
        )}
        <Field label="Correo institucional" hint="Debe terminar en .edu o .ac">
          <input type="email" value={form.email} onChange={(event) => update('email', event.target.value)} placeholder="nombre@universidad.edu" required />
        </Field>
        <Field label="Contraseña" hint="Mínimo 6 caracteres">
          <input type="password" value={form.password} onChange={(event) => update('password', event.target.value)} minLength={6} required />
        </Field>
        <button className="button button-primary button-full" type="submit" disabled={busy}>{busy ? 'Procesando…' : isRegister ? 'Crear cuenta' : 'Entrar'}</button>
        <p className="form-switch">
          {isRegister ? '¿Ya tienes cuenta? ' : '¿Aún no tienes cuenta? '}
          <a href={isRegister ? '#/login' : '#/registro'}>{isRegister ? 'Inicia sesión' : 'Regístrate'}</a>
        </p>
      </form>
      {isDemo && (
        <div className="card muted-card">
          <h2>Prueba rápida</h2>
          <p className="muted">Contraseña: <code>demo1234</code></p>
          <div className="demo-account-buttons">
            {DEMO_ACCOUNTS.map((account) => (
              <button key={account.email} type="button" className="button button-small" onClick={() => setForm((current) => ({ ...current, email: account.email, password: 'demo1234' }))}>
                {account.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </Screen>
  )
}

function CatalogScreen() {
  const { categories } = useApp()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [sort, setSort] = useState('recent')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    setLoading(true)
    api.getCatalog({ search, category, sort })
      .then((result) => {
        if (alive) {
          setItems(result.items || [])
          setError('')
        }
      })
      .catch((failure) => {
        if (alive) setError(failure.message)
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => { alive = false }
  }, [search, category, sort])

  const hasFilters = Boolean(search.trim() || category)

  return (
    <Screen
      title="Catálogo"
      subtitle="Lo que venden los estudiantes, ordenado por lo más reciente."
      actions={<>
        <a className="button button-primary button-small" href="#/publicar">+ Publicar oferta</a>
        <a className="button button-ghost button-small" href="#/perfil">Mi perfil</a>
      </>}
    >
      <div className="filter-card card">
        <label className="search-field">
          <span aria-hidden="true">⌕</span>
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar ofertas por título…" aria-label="Buscar ofertas por título" />
        </label>
        <div className="chips" aria-label="Filtrar por categoría">
          <button type="button" className={`chip ${!category ? 'chip-active' : ''}`} onClick={() => setCategory('')}>Todas</button>
          {categories.map((item) => (
            <button key={item.id} type="button" className={`chip ${category === item.id ? 'chip-active' : ''}`} onClick={() => setCategory(item.id)}>{item.name}</button>
          ))}
        </div>
        <div className="sort-row">
          <label htmlFor="sort-select">Ordenar por</label>
          <select id="sort-select" value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="recent">Más recientes</option>
            <option value="price">Precio (menor a mayor)</option>
          </select>
        </div>
      </div>

      {error && <Banner kind="error">{error}</Banner>}

      {loading ? (
        <p className="loading-line">Cargando ofertas…</p>
      ) : items.length === 0 ? (
        hasFilters ? (
          <EmptyState
            icon="⌕"
            title="Sin resultados"
            text="No encontramos ofertas con esa búsqueda o categoría."
            action={<button type="button" className="button button-primary" onClick={() => { setSearch(''); setCategory('') }}>Limpiar filtros</button>}
          />
        ) : (
          <EmptyState
            icon="◇"
            title="Todavía no hay ofertas"
            text="Sé la primera persona en publicar algo en el campus."
            action={<a className="button button-primary" href="#/publicar">Publicar la primera oferta</a>}
          />
        )
      ) : (
        <>
          <p className="results-count">{items.length} {items.length === 1 ? 'oferta encontrada' : 'ofertas encontradas'}</p>
          <div className="product-grid">
            {items.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        </>
      )}
    </Screen>
  )
}

function DetailScreen({ id }) {
  const { user, showError, setToast } = useApp()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [missing, setMissing] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reason, setReason] = useState('spam')
  const [details, setDetails] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    setLoading(true)
    setMissing(false)
    api.getProduct(id)
      .then((result) => { if (alive) setProduct(result) })
      .catch(async () => {
        // En demo, el administrador también puede inspeccionar una oferta oculta.
        if (isDemo && user?.role === 'admin') {
          try {
            const result = await api.adminListProducts()
            const hidden = result.items.find((item) => item.id === id && item.status === 'hidden')
            if (hidden && alive) {
              setProduct(hidden)
              return
            }
          } catch {
            // Se mantiene el estado de "no disponible".
          }
        }
        if (alive) setMissing(true)
      })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [id])

  async function submitReport(event) {
    event.preventDefault()
    setBusy(true)
    try {
      await api.createReport({ productId: id, reason, details })
      setSent(true)
      setReportOpen(false)
      setToast('Reporte enviado. Gracias por avisar.')
    } catch (failure) {
      showError(failure)
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Screen title="Detalle de oferta"><p className="loading-line">Cargando oferta…</p></Screen>
  if (missing || !product) {
    return (
      <Screen title="Detalle de oferta">
        <EmptyState icon="◇" title="Oferta no disponible" text="Puede que se haya eliminado u ocultado." action={<a className="button button-primary" href="#/catalogo">Volver al catálogo</a>} />
      </Screen>
    )
  }

  const digits = String(product.sellerWhatsapp || '').replace(/\D/g, '')
  const message = encodeURIComponent(`Hola, me interesa tu oferta "${product.title}" de Mercado U.`)

  return (
    <Screen title={product.title} subtitle={`${product.categoryName || product.categoryId} · ${money.format(product.price)}`} actions={<a className="button button-ghost button-small" href="#/catalogo">← Volver al catálogo</a>}>
      <div className="detail-grid">
        <div className="detail-photos">
          {(product.photos || []).length ? product.photos.map((src, index) => <Photo key={index} src={src} alt={`${product.title} ${index + 1}`} className="detail-photo" />) : <Photo src="" alt="" className="detail-photo" />}
        </div>
        <div className="card detail-info">
          <StatusBadge status={product.status} />
          <h2 className="detail-price">{money.format(product.price)}</h2>
          <p className="detail-description">{product.description}</p>
          <div className="seller-box">
            <span className="muted">Vendido por</span>
            <strong>{product.sellerDisplayName}</strong>
            <span className="muted">{product.sellerWhatsapp || 'Sin WhatsApp disponible'}</span>
          </div>
          <div className="detail-actions">
            {digits ? (
              <a className="button button-primary button-full" href={`https://wa.me/${digits}?text=${message}`} target="_blank" rel="noreferrer">Contactar por WhatsApp</a>
            ) : (
              <button className="button button-primary button-full" type="button" disabled>Contactar por WhatsApp</button>
            )}
            <button className="button button-ghost button-full" type="button" onClick={() => setReportOpen((value) => !value)}>Reportar oferta</button>
          </div>
          {product.status === 'sold_out' && <Banner kind="warning">Esta oferta está agotada, pero sigue visible.</Banner>}
          {product.status === 'hidden' && <Banner kind="warning">Esta oferta está oculta por moderación y no aparece en el catálogo.</Banner>}
          {sent && <Banner kind="success">Reporte enviado correctamente.</Banner>}
          {reportOpen && (
            <form className="report-form" onSubmit={submitReport}>
              <h3>Reportar esta oferta</h3>
              {!user ? <Banner kind="warning">Inicia sesión para enviar un reporte. <a href="#/login">Ir a login</a></Banner> : (
                <>
                  <Field label="Motivo">
                    <select value={reason} onChange={(event) => setReason(event.target.value)}>
                      {Object.entries(REASONS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </Field>
                  <Field label="Detalles (opcional)">
                    <textarea value={details} onChange={(event) => setDetails(event.target.value)} maxLength={500} rows={3} placeholder="Cuéntanos qué ocurre…" />
                  </Field>
                  <button className="button button-primary button-full" type="submit" disabled={busy}>{busy ? 'Enviando…' : 'Enviar reporte'}</button>
                </>
              )}
            </form>
          )}
        </div>
      </div>
    </Screen>
  )
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'))
    reader.readAsDataURL(file)
  })
}

function ProductFormScreen({ id }) {
  const { user, showError, setToast, categories } = useApp()
  const editing = Boolean(id)
  const [form, setForm] = useState({ title: '', description: '', price: '', categoryId: categories[0]?.id || 'comida', photos: [], whatsapp: user?.whatsapp || '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [urlInput, setUrlInput] = useState('')

  useEffect(() => {
    if (!editing) return
    let alive = true
    api.getProduct(id)
      .then((product) => {
        if (!alive) return
        setForm({
          title: product.title,
          description: product.description,
          price: String(product.price),
          categoryId: product.categoryId,
          photos: product.photos || [],
          whatsapp: product.sellerWhatsapp || user?.whatsapp || '',
        })
      })
      .catch((failure) => { if (alive) showError(failure) })
    return () => { alive = false }
  }, [id, editing])

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function addFiles(event) {
    const files = Array.from(event.target.files || [])
    const available = 3 - form.photos.length
    if (files.length > available) setError('Puedes añadir hasta 3 fotos.')
    try {
      const images = await Promise.all(files.slice(0, available).map(readFileAsDataUrl))
      setForm((current) => ({ ...current, photos: [...current.photos, ...images].slice(0, 3) }))
      setError('')
    } catch (failure) {
      setError(failure.message)
    }
    event.target.value = ''
  }

  function addUrl() {
    const url = urlInput.trim()
    if (!url) return
    if (form.photos.length >= 3) {
      setError('Puedes añadir hasta 3 fotos.')
      return
    }
    update('photos', [...form.photos, url])
    setUrlInput('')
    setError('')
  }

  function validate() {
    const issues = []
    if (!form.title.trim()) issues.push('El título es obligatorio.')
    if (!form.description.trim()) issues.push('La descripción es obligatoria.')
    if (!(Number(form.price) >= 0) || form.price === '') issues.push('Indica un precio válido (0 o mayor).')
    if (!form.categoryId) issues.push('Selecciona una categoría.')
    if (!form.whatsapp.trim()) issues.push('El WhatsApp de contacto es obligatorio.')
    if (form.photos.length > 3) issues.push('Máximo 3 fotos.')
    return issues
  }

  async function submit(event) {
    event.preventDefault()
    const issues = validate()
    if (issues.length) {
      setError(issues.join(' '))
      return
    }
    setError('')
    setBusy(true)
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      categoryId: form.categoryId,
      photos: form.photos,
      whatsapp: form.whatsapp.trim(),
    }
    try {
      const result = editing ? await api.updateProduct(id, payload) : await api.createProduct(payload)
      setToast(editing ? 'Oferta actualizada.' : 'Oferta publicada.')
      navigate(`/oferta/${result.id}`)
    } catch (failure) {
      setError(failure.details?.length ? failure.details.join(' ') : failure.message)
      showError(failure)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen title={editing ? 'Editar publicación' : 'Publicar oferta'} subtitle="Los campos marcados son obligatorios. La foto es opcional." actions={<a className="button button-ghost button-small" href={editing ? '#/perfil' : '#/catalogo'}>Cancelar</a>}>
      <form className="card form-card" onSubmit={submit}>
        {error && <Banner kind="error">{error}</Banner>}
        <Field label="Título / nombre de la oferta">
          <input value={form.title} onChange={(event) => update('title', event.target.value)} maxLength={120} placeholder="Ej. Pizza casera por porción" required />
        </Field>
        <Field label="Descripción">
          <textarea value={form.description} onChange={(event) => update('description', event.target.value)} maxLength={1000} rows={4} placeholder="Describe brevemente tu oferta…" required />
        </Field>
        <div className="form-row">
          <Field label="Precio ($)">
            <input type="number" min="0" step="0.01" value={form.price} onChange={(event) => update('price', event.target.value)} placeholder="45" required />
          </Field>
          <Field label="Categoría">
            <select value={form.categoryId} onChange={(event) => update('categoryId', event.target.value)}>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </Field>
        </div>
        <Field label="WhatsApp de contacto">
          <input value={form.whatsapp} onChange={(event) => update('whatsapp', event.target.value)} maxLength={40} placeholder="+52 555 100 1001" required />
          <span className="field-hint">Se muestra en el detalle de tu oferta.</span>
        </Field>
        <div className="photo-field">
          <span className="field-label">Fotos (máx. 3) · {form.photos.length}/3</span>
          {isDemo ? (
            <input type="file" accept="image/*" multiple onChange={addFiles} disabled={form.photos.length >= 3} />
          ) : (
            <div className="url-photo-row">
              <input type="url" value={urlInput} onChange={(event) => setUrlInput(event.target.value)} placeholder="https://…/foto.jpg" />
              <button type="button" className="button button-small" onClick={addUrl} disabled={form.photos.length >= 3}>Añadir</button>
            </div>
          )}
          <span className="field-hint">{isDemo ? 'Las fotos se guardan en este navegador (demo).' : 'Con API se guardan URLs de imagen.'}</span>
          {form.photos.length > 0 && (
            <div className="photo-preview-row">
              {form.photos.map((src, index) => (
                <div className="photo-preview" key={index}>
                  <Photo src={src} alt={`Foto ${index + 1}`} />
                  <button type="button" className="icon-button" aria-label={`Quitar foto ${index + 1}`} onClick={() => update('photos', form.photos.filter((_, position) => position !== index))}>×</button>
                </div>
              ))}
            </div>
          )}
        </div>
        <button className="button button-primary button-full" type="submit" disabled={busy}>{busy ? 'Guardando…' : editing ? 'Guardar cambios' : 'Publicar oferta'}</button>
      </form>
    </Screen>
  )
}

function ProfileScreen() {
  const { user, setUser, showError, setToast } = useApp()
  const [profile, setProfile] = useState({ displayName: user.displayName, whatsapp: user.whatsapp })
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  function refresh() {
    return api.getMyProducts()
      .then((result) => setItems(result.items || []))
      .catch((failure) => showError(failure))
      .finally(() => setLoading(false))
  }

  useEffect(() => { refresh() }, [])

  async function saveProfile(event) {
    event.preventDefault()
    setSaving(true)
    try {
      const updated = await api.updateProfile(profile)
      const nextUser = { ...user, ...updated }
      try { localStorage.setItem('mercado-u-session', JSON.stringify(nextUser)) } catch { /* memoria */ }
      setUser(nextUser)
      setToast('Datos visibles actualizados.')
    } catch (failure) {
      showError(failure)
    } finally {
      setSaving(false)
    }
  }

  async function changeStatus(product) {
    const next = product.status === 'sold_out' ? 'available' : 'sold_out'
    try {
      await api.updateStatus(product.id, next)
      setToast(next === 'sold_out' ? 'Oferta marcada como agotada.' : 'Oferta disponible de nuevo.')
      await refresh()
    } catch (failure) {
      showError(failure)
    }
  }

  async function remove(product) {
    if (!window.confirm(`¿Eliminar la oferta "${product.title}"?`)) return
    try {
      await api.deleteProduct(product.id)
      setToast('Oferta eliminada.')
      await refresh()
    } catch (failure) {
      showError(failure)
    }
  }

  return (
    <Screen title="Mi perfil / Mis publicaciones" subtitle={`${user.email} · ${roleLabel(user.role)}`} actions={<a className="button button-primary button-small" href="#/publicar">+ Publicar oferta</a>}>
      <form className="card form-card" onSubmit={saveProfile}>
        <h2>Datos visibles</h2>
        <div className="form-row">
          <Field label="Nombre visible">
            <input value={profile.displayName} onChange={(event) => setProfile((current) => ({ ...current, displayName: event.target.value }))} maxLength={80} required />
          </Field>
          <Field label="WhatsApp">
            <input value={profile.whatsapp} onChange={(event) => setProfile((current) => ({ ...current, whatsapp: event.target.value }))} maxLength={40} required />
          </Field>
        </div>
        {!isDemo && <p className="muted small-note">El contrato actual no tiene endpoint de perfil: estos datos se guardan solo en este dispositivo.</p>}
        <button className="button button-ghost" type="submit" disabled={saving}>{saving ? 'Guardando…' : 'Guardar datos'}</button>
      </form>

      <div className="section-title-row"><h2>Mis publicaciones</h2><span className="muted">{items.length} en total</span></div>
      {loading ? <p className="loading-line">Cargando tus ofertas…</p> : items.length === 0 ? (
        <EmptyState icon="◇" title="Aún no publicas nada" text="Tu primera oferta aparecerá aquí." action={<a className="button button-primary" href="#/publicar">Publicar oferta</a>} />
      ) : (
        <div className="owner-list">
          {items.map((product) => (
            <article className="card owner-item" key={product.id}>
              <Photo src={product.photos?.[0]} alt={product.title} className="owner-photo" />
              <div className="owner-details">
                <div className="card-title-row"><h3>{product.title}</h3><StatusBadge status={product.status} /></div>
                <p className="muted">{money.format(product.price)} · {product.categoryName}</p>
                {product.status === 'hidden' && <p className="small-note">Oculta por moderación. No aparece en el catálogo.</p>}
                <div className="owner-actions">
                  <a className="button button-small button-ghost" href={`#/editar/${product.id}`}>Editar</a>
                  <button type="button" className="button button-small button-ghost" onClick={() => changeStatus(product)} disabled={product.status === 'hidden'}>
                    {product.status === 'sold_out' ? 'Marcar disponible' : 'Marcar agotada'}
                  </button>
                  <button type="button" className="button button-small button-danger" onClick={() => remove(product)}>Eliminar</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </Screen>
  )
}

function AdminScreen() {
  const { showError, setToast } = useApp()
  const [reports, setReports] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  function refresh() {
    return Promise.all([api.getAdminReports(), api.adminListProducts()])
      .then(([reportResult, productResult]) => {
        setReports(reportResult.items || [])
        setProducts(productResult.items || [])
      })
      .catch((failure) => showError(failure))
      .finally(() => setLoading(false))
  }

  useEffect(() => { refresh() }, [])

  async function resolve(report, status) {
    try {
      await api.resolveReport(report.id, status)
      setToast(status === 'resolved' ? 'Reporte marcado como resuelto.' : 'Reporte descartado.')
      await refresh()
    } catch (failure) {
      showError(failure)
    }
  }

  async function moderate(product, status) {
    try {
      await api.moderateProduct(product.id, status)
      setToast(status === 'hidden' ? 'Oferta ocultada.' : 'Oferta restaurada.')
      await refresh()
    } catch (failure) {
      showError(failure)
    }
  }

  return (
    <Screen title="Panel de administración" subtitle="Reportes de la comunidad y moderación de ofertas.">
      <div className="section-title-row"><h2>Reportes</h2><span className="muted">{reports.length} en total</span></div>
      {loading ? <p className="loading-line">Cargando panel…</p> : reports.length === 0 ? (
        <div className="card"><p className="muted">No hay reportes pendientes.</p></div>
      ) : (
        <div className="admin-list">
          {reports.map((report) => (
            <article className="card admin-item" key={report.id}>
              <div className="admin-item-main">
                <div className="card-title-row"><h3>{REASONS[report.reason] || report.reason}</h3><StatusBadge status={report.status} /></div>
                <p className="muted">Oferta: <code>{report.productId}</code> · Reportada por <code>{report.reporterId}</code></p>
                {report.details && <p>{report.details}</p>}
              </div>
              {report.status === 'pending' && (
                <div className="owner-actions">
                  <button type="button" className="button button-small button-ghost" onClick={() => resolve(report, 'resolved')}>Marcar resuelto</button>
                  <button type="button" className="button button-small button-ghost" onClick={() => resolve(report, 'dismissed')}>Descartar</button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <div className="section-title-row"><h2>Moderación de ofertas</h2><span className="muted">{products.length} publicaciones</span></div>
      {products.length === 0 ? (
        <div className="card"><p className="muted">No hay ofertas para moderar.</p></div>
      ) : (
        <div className="admin-list">
          {products.map((product) => (
            <article className="card admin-item" key={product.id}>
              <div className="admin-item-main">
                <div className="card-title-row"><h3>{product.title}</h3><StatusBadge status={product.status} /></div>
                <p className="muted">{money.format(product.price)} · {product.categoryName} · {product.sellerDisplayName}</p>
              </div>
              <div className="owner-actions">
                {product.status === 'hidden' ? (
                  <button type="button" className="button button-small button-ghost" onClick={() => moderate(product, 'available')}>Restaurar</button>
                ) : (
                  <button type="button" className="button button-small button-danger" onClick={() => moderate(product, 'hidden')}>Ocultar</button>
                )}
                <a className="button button-small button-ghost" href={`#/oferta/${product.id}`}>Ver detalle</a>
              </div>
            </article>
          ))}
        </div>
      )}
    </Screen>
  )
}

function NotFoundScreen() {
  return (
    <Screen title="Página no encontrada">
      <EmptyState icon="?" title="Ruta desconocida" text="Regresa al catálogo para seguir explorando." action={<a className="button button-primary" href="#/catalogo">Ir al catálogo</a>} />
    </Screen>
  )
}
