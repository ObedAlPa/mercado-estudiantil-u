// In-memory seed data. Every backend start recreates this state from scratch.

const categories = [
  { id: 'comida', name: 'Comida', description: 'Platos, bebidas y repostería' },
  { id: 'utiles', name: 'Útiles', description: 'Cuadernos, libros y materiales' },
  { id: 'ropa', name: 'Ropa', description: 'Prendas y accesorios' },
  { id: 'tutorias', name: 'Tutorías', description: 'Ayuda académica entre estudiantes' }
];

const users = [
  {
    id: 'u1',
    email: 'ana@universidad.edu',
    password: 'demo1234',
    displayName: 'Ana Pérez',
    whatsapp: '+52 555 100 1001',
    role: 'seller'
  },
  {
    id: 'u2',
    email: 'lucas@universidad.edu',
    password: 'demo1234',
    displayName: 'Lucas Ruiz',
    whatsapp: '+52 555 100 1002',
    role: 'seller'
  },
  {
    id: 'u3',
    email: 'admin@universidad.edu',
    password: 'demo1234',
    displayName: 'Docente moderador',
    whatsapp: '+52 555 100 1003',
    role: 'admin'
  }
];

const products = [
  {
    id: 'p1',
    title: 'Pizza casera por porción',
    description: 'Pizza recién horneada, entrega en el campus.',
    price: 45,
    categoryId: 'comida',
    photos: ['https://example.invalid/photos/pizza-1.jpg'],
    status: 'available',
    sellerId: 'u1',
    createdAt: '2026-11-20T10:00:00.000Z'
  },
  {
    id: 'p2',
    title: 'Cuaderno universitario',
    description: 'Cuaderno de 100 hojas, sin usar.',
    price: 30,
    categoryId: 'utiles',
    photos: [],
    status: 'available',
    sellerId: 'u2',
    createdAt: '2026-11-19T12:30:00.000Z'
  },
  {
    id: 'p3',
    title: 'Cazadora de invierno talla M',
    description: 'Chaqueta en buen estado, color azul.',
    price: 250,
    categoryId: 'ropa',
    photos: [
      'https://example.invalid/photos/jacket-1.jpg',
      'https://example.invalid/photos/jacket-2.jpg'
    ],
    status: 'available',
    sellerId: 'u1',
    createdAt: '2026-11-18T09:15:00.000Z'
  },
  {
    id: 'p4',
    title: 'Tutoría de cálculo diferencial',
    description: 'Sesión de una hora, presencial o por videollamada.',
    price: 120,
    categoryId: 'tutorias',
    photos: [],
    status: 'available',
    sellerId: 'u2',
    createdAt: '2026-11-17T16:45:00.000Z'
  },
  {
    id: 'p5',
    title: 'Oferta oculta por moderación',
    description: 'Producto de ejemplo en estado oculto.',
    price: 10,
    categoryId: 'comida',
    photos: [],
    status: 'hidden',
    sellerId: 'u2',
    createdAt: '2026-11-16T11:00:00.000Z'
  },
  {
    id: 'p6',
    title: 'Lápices para dibujo',
    description: 'Set de 12 lápices, agotado temporalmente.',
    price: 60,
    categoryId: 'utiles',
    photos: [],
    status: 'sold_out',
    sellerId: 'u1',
    createdAt: '2026-11-15T14:20:00.000Z'
  }
];

const reports = [
  {
    id: 'r1',
    productId: 'p3',
    reporterId: 'u2',
    reason: 'other',
    details: 'La foto no corresponde al producto.',
    status: 'pending',
    createdAt: '2026-11-21T08:00:00.000Z'
  }
];

function createStore() {
  return {
    categories: structuredClone(categories),
    users: structuredClone(users),
    products: structuredClone(products),
    reports: structuredClone(reports),
    nextUserId: 4,
    nextProductId: 7,
    nextReportId: 2
  };
}

module.exports = { createStore };
