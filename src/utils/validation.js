import { IMAGE_MAX_BYTES, IMAGE_TYPES, CATEGORIES, PRIORITIES } from './constants';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateImageFile(file) {
  if (!file) return null;
  if (!IMAGE_TYPES.includes(file.type)) return 'Only JPG, PNG or WEBP images are allowed.';
  if (file.size > IMAGE_MAX_BYTES) return 'Image must be 5 MB or smaller.';
  return null;
}

export function validateIssueForm(values, imageFile) {
  const errors = {};
  const title = values.title.trim();
  const description = values.description.trim();
  const address = values.address.trim();

  if (title.length < 5) errors.title = 'Title must be at least 5 characters.';
  else if (title.length > 120) errors.title = 'Title must be at most 120 characters.';

  if (!CATEGORIES.some((c) => c.value === values.category)) errors.category = 'Choose a category.';

  if (description.length < 20) errors.description = 'Please describe the problem (at least 20 characters).';
  else if (description.length > 2000) errors.description = 'Description must be at most 2000 characters.';

  if (address.length < 3) errors.address = 'Enter the address or a nearby landmark.';
  else if (address.length > 255) errors.address = 'Address is too long.';

  const lat = Number(values.latitude);
  const lng = Number(values.longitude);
  if (values.latitude === '' || values.longitude === '' || Number.isNaN(lat) || Number.isNaN(lng)) {
    errors.location = 'Pick the location on the map.';
  } else if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    errors.location = 'Coordinates are out of range.';
  }

  if (!PRIORITIES.some((p) => p.value === values.priority)) errors.priority = 'Choose a priority.';

  const imageError = validateImageFile(imageFile);
  if (imageError) errors.image = imageError;

  return errors;
}

export function validatePassword(password) {
  if (password.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Password must contain letters and numbers.';
  }
  return null;
}
