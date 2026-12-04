// Validation helpers shared by the route handlers.

// Accepted institutional domains: universidad.edu, uni.edu.mx, uni.ac.uk, etc.
// Public providers such as gmail.com or hotmail.com are rejected.
const INSTITUTIONAL_EMAIL = /^[^@\s]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:edu|ac)(?:\.[a-z]{2})?$/i;

function isInstitutionalEmail(value) {
  return typeof value === 'string' && INSTITUTIONAL_EMAIL.test(value.trim());
}

function isNonEmptyString(value, maxLength = 500) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength;
}

function validateRegistration(body) {
  const errors = [];
  if (!isInstitutionalEmail(body.email)) {
    errors.push('email debe ser un correo institucional válido (*.edu o *.edu.xx).');
  }
  if (!isNonEmptyString(body.password, 100) || body.password.length < 6) {
    errors.push('password debe tener al menos 6 caracteres.');
  }
  if (!isNonEmptyString(body.displayName, 80)) {
    errors.push('displayName es obligatorio.');
  }
  if (!isNonEmptyString(body.whatsapp, 40)) {
    errors.push('whatsapp es obligatorio.');
  }
  return errors;
}

function validateProduct(body, categoryIds) {
  const errors = [];
  if (!isNonEmptyString(body.title, 120)) {
    errors.push('title es obligatorio (máximo 120 caracteres).');
  }
  if (!isNonEmptyString(body.description, 1000)) {
    errors.push('description es obligatoria (máximo 1000 caracteres).');
  }
  if (typeof body.price !== 'number' || !Number.isFinite(body.price) || body.price < 0) {
    errors.push('price debe ser un número mayor o igual a cero.');
  }
  if (!categoryIds.includes(body.categoryId)) {
    errors.push('categoryId no corresponde a una categoría existente.');
  }
  if (!Array.isArray(body.photos) || body.photos.length > 3) {
    errors.push('photos debe ser un arreglo de hasta 3 elementos.');
  } else if (!body.photos.every((photo) => isNonEmptyString(photo, 500))) {
    errors.push('cada elemento de photos debe ser una cadena no vacía.');
  }
  return errors;
}

function validationError(response, errors) {
  return response.status(400).json({
    error: 'VALIDATION_ERROR',
    message: 'La solicitud contiene datos inválidos.',
    details: errors
  });
}

module.exports = {
  INSTITUTIONAL_EMAIL,
  isInstitutionalEmail,
  validateRegistration,
  validateProduct,
  validationError
};
