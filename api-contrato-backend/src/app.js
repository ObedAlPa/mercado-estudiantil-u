const express = require('express');

const { createStore } = require('./seed');
const { issueToken, requireAuth, requireAdmin } = require('./auth');
const {
  isInstitutionalEmail,
  validateRegistration,
  validateProduct,
  validationError
} = require('./validation');

const VISIBLE_STATUSES = ['available', 'sold_out'];

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    whatsapp: user.whatsapp,
    role: user.role
  };
}

function createApp() {
  const app = express();
  const store = createStore();

  app.use(express.json());

  function findProduct(id) {
    return store.products.find((product) => product.id === id);
  }

  function publicProduct(product) {
    const seller = store.users.find((user) => user.id === product.sellerId);
    const category = store.categories.find((item) => item.id === product.categoryId);
    return {
      id: product.id,
      title: product.title,
      description: product.description,
      price: product.price,
      categoryId: product.categoryId,
      categoryName: category ? category.name : null,
      photos: product.photos,
      status: product.status,
      sellerId: product.sellerId,
      sellerDisplayName: seller ? seller.displayName : null,
      sellerWhatsapp: seller ? seller.whatsapp : null,
      createdAt: product.createdAt
    };
  }

  function notFound(response, entity) {
    return response.status(404).json({
      error: 'NOT_FOUND',
      message: `${entity} no existe o no está disponible.`
    });
  }

  function forbidden(response, message) {
    return response.status(403).json({ error: 'FORBIDDEN', message });
  }

  // Authentication ----------------------------------------------------------

  app.post('/auth/register', (request, response) => {
    const body = request.body || {};
    const errors = validateRegistration(body);
    if (errors.length > 0) return validationError(response, errors);

    const email = body.email.trim().toLowerCase();
    if (store.users.some((user) => user.email.toLowerCase() === email)) {
      return response.status(409).json({
        error: 'EMAIL_ALREADY_EXISTS',
        message: 'Ya existe una cuenta con ese correo institucional.'
      });
    }

    const user = {
      id: `u${store.nextUserId++}`,
      email,
      password: body.password,
      displayName: body.displayName.trim(),
      whatsapp: body.whatsapp.trim(),
      role: 'seller'
    };
    store.users.push(user);

    return response.status(201).json({ user: publicUser(user), token: issueToken(user.id) });
  });

  app.post('/auth/login', (request, response) => {
    const body = request.body || {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const user = store.users.find((candidate) => candidate.email.toLowerCase() === email);

    if (!user || user.password !== body.password) {
      return response.status(401).json({
        error: 'INVALID_CREDENTIALS',
        message: 'Correo o contraseña incorrectos.'
      });
    }

    return response.status(200).json({ user: publicUser(user), token: issueToken(user.id) });
  });

  // Categories and catalog --------------------------------------------------

  app.get('/categories', (request, response) => {
    return response.status(200).json({ items: store.categories, total: store.categories.length });
  });

  app.get('/catalog', (request, response) => {
    const sort = request.query.sort || 'recent';
    if (!['recent', 'price'].includes(sort)) {
      return validationError(response, ['sort debe ser "recent" o "price".']);
    }

    const search = String(request.query.search || '').trim().toLowerCase();
    const category = String(request.query.category || '').trim();

    const items = store.products
      .filter((product) => VISIBLE_STATUSES.includes(product.status))
      .filter((product) => !category || product.categoryId === category)
      .filter((product) => {
        if (!search) return true;
        return (
          product.title.toLowerCase().includes(search) ||
          product.description.toLowerCase().includes(search)
        );
      })
      .sort((left, right) => {
        if (sort === 'price') return left.price - right.price;
        return right.createdAt.localeCompare(left.createdAt);
      })
      .map(publicProduct);

    return response.status(200).json({ items, total: items.length });
  });

  app.get('/products/:id', (request, response) => {
    const product = findProduct(request.params.id);
    if (!product || !VISIBLE_STATUSES.includes(product.status)) return notFound(response, 'El producto');
    return response.status(200).json(publicProduct(product));
  });

  // Seller operations -------------------------------------------------------

  app.post('/products', requireAuth(store), (request, response) => {
    const body = request.body || {};
    const errors = validateProduct(body, store.categories.map((category) => category.id));
    if (errors.length > 0) return validationError(response, errors);

    const product = {
      id: `p${store.nextProductId++}`,
      title: body.title.trim(),
      description: body.description.trim(),
      price: body.price,
      categoryId: body.categoryId,
      photos: body.photos || [],
      status: 'available',
      sellerId: request.user.id,
      createdAt: new Date().toISOString()
    };
    store.products.push(product);

    return response.status(201).json(publicProduct(product));
  });

  app.patch('/products/:id', requireAuth(store), (request, response) => {
    const product = findProduct(request.params.id);
    if (!product || product.status === 'deleted') return notFound(response, 'El producto');
    if (product.sellerId !== request.user.id) {
      return forbidden(response, 'Solo el vendedor dueño de la publicación puede editarla.');
    }

    const body = request.body || {};
    const merged = { ...product, ...body };
    const errors = validateProduct(merged, store.categories.map((category) => category.id));
    if (errors.length > 0) return validationError(response, errors);

    product.title = merged.title.trim();
    product.description = merged.description.trim();
    product.price = merged.price;
    product.categoryId = merged.categoryId;
    product.photos = merged.photos;

    return response.status(200).json(publicProduct(product));
  });

  app.patch('/products/:id/status', requireAuth(store), (request, response) => {
    const product = findProduct(request.params.id);
    if (!product || product.status === 'deleted') return notFound(response, 'El producto');
    if (product.sellerId !== request.user.id) {
      return forbidden(response, 'Solo el vendedor dueño de la publicación puede cambiar su estado.');
    }

    const status = (request.body || {}).status;
    if (!['available', 'sold_out'].includes(status)) {
      return validationError(response, ['status debe ser "available" o "sold_out".']);
    }

    product.status = status;
    return response.status(200).json(publicProduct(product));
  });

  app.delete('/products/:id', requireAuth(store), (request, response) => {
    const product = findProduct(request.params.id);
    if (!product || product.status === 'deleted') return notFound(response, 'El producto');
    if (product.sellerId !== request.user.id) {
      return forbidden(response, 'Solo el vendedor dueño de la publicación puede eliminarla.');
    }

    product.status = 'deleted';
    return response.status(204).end();
  });

  app.get('/me/products', requireAuth(store), (request, response) => {
    const items = store.products
      .filter((product) => product.sellerId === request.user.id)
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
      .map(publicProduct);

    return response.status(200).json({ items, total: items.length });
  });

  // Reports and moderation --------------------------------------------------

  app.post('/reports', requireAuth(store), (request, response) => {
    const body = request.body || {};
    const errors = [];
    const product = findProduct(body.productId);

    if (!product || product.status === 'deleted') {
      errors.push('productId no corresponde a una publicación existente.');
    }
    if (!['spam', 'inappropriate', 'other'].includes(body.reason)) {
      errors.push('reason debe ser "spam", "inappropriate" u "other".');
    }
    if (body.details !== undefined && typeof body.details !== 'string') {
      errors.push('details debe ser una cadena de texto.');
    }
    if (errors.length > 0) return validationError(response, errors);

    const report = {
      id: `r${store.nextReportId++}`,
      productId: body.productId,
      reporterId: request.user.id,
      reason: body.reason,
      details: body.details || '',
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    store.reports.push(report);

    return response.status(201).json(report);
  });

  app.get('/admin/reports', requireAuth(store), requireAdmin, (request, response) => {
    return response.status(200).json({ items: store.reports, total: store.reports.length });
  });

  app.patch('/admin/reports/:id', requireAuth(store), requireAdmin, (request, response) => {
    const report = store.reports.find((item) => item.id === request.params.id);
    if (!report) return notFound(response, 'El reporte');

    const status = (request.body || {}).status;
    if (!['resolved', 'dismissed'].includes(status)) {
      return validationError(response, ['status debe ser "resolved" o "dismissed".']);
    }

    report.status = status;
    return response.status(200).json(report);
  });

  app.patch('/admin/products/:id/moderation', requireAuth(store), requireAdmin, (request, response) => {
    const product = findProduct(request.params.id);
    if (!product || product.status === 'deleted') return notFound(response, 'El producto');

    const status = (request.body || {}).status;
    if (!['hidden', 'available'].includes(status)) {
      return validationError(response, ['status debe ser "hidden" o "available".']);
    }

    product.status = status;
    return response.status(200).json(publicProduct(product));
  });

  // JSON fallback for unknown routes and malformed bodies.
  app.use((request, response) => notFound(response, 'El recurso'));
  app.use((error, request, response, next) => {
    if (response.headersSent) return next(error);
    return response.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'El cuerpo de la solicitud no es JSON válido.'
    });
  });

  return app;
}

module.exports = { createApp };
