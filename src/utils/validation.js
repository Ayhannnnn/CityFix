import { IMAGE_MAX_BYTES, IMAGE_TYPES, CATEGORIES, PRIORITIES } from './constants';

// All functions return translation keys (e.g. 'validation.email'), shown with t().
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateImageFile(file) {
  if (!file) return null;
  if (!IMAGE_TYPES.includes(file.type)) return 'validation.imageType';
  if (file.size > IMAGE_MAX_BYTES) return 'validation.imageSize';
  return null;
}

export function validateIssueForm(values, imageFile) {
  const errors = {};
  const title = values.title.trim();
  const description = values.description.trim();
  const address = values.address.trim();

  if (title.length < 5) errors.title = 'validation.titleMin';
  else if (title.length > 120) errors.title = 'validation.titleMax';

  if (!CATEGORIES.some((c) => c.value === values.category)) errors.category = 'validation.category';

  if (description.length < 20) errors.description = 'validation.descMin';
  else if (description.length > 2000) errors.description = 'validation.descMax';

  if (address.length < 3) errors.address = 'validation.address';
  else if (address.length > 255) errors.address = 'validation.addressLong';

  const lat = Number(values.latitude);
  const lng = Number(values.longitude);
  if (values.latitude === '' || values.longitude === '' || Number.isNaN(lat) || Number.isNaN(lng)) {
    errors.location = 'validation.location';
  } else if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    errors.location = 'validation.coordsRange';
  }

  if (!PRIORITIES.some((p) => p.value === values.priority)) errors.priority = 'validation.priority';

  const imageError = validateImageFile(imageFile);
  if (imageError) errors.image = imageError;

  return errors;
}

export function validatePassword(password) {
  if (password.length < 8) return 'validation.passwordLength';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'validation.passwordMix';
  return null;
}
