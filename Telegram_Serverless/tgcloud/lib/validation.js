/**
 * MiroNime — input sanitization + EndpointError helpers.
 */

import { EndpointError } from 'sdk';

const MAX_STRING = 2000;
const MAX_TEXT = 10000;
const MAX_URL = 2048;

/** Trim + collapse whitespace; reject non-strings / oversized values. */
export function sanitizeString(value, { max = MAX_STRING, required = false, field = 'field' } = {}) {
  if (value == null) {
    if (required) throw new EndpointError(`فیلد ${field} الزامی است.`, { code: 'MISSING_FIELD' });
    return '';
  }
  if (typeof value !== 'string') {
    throw new EndpointError(`فیلد ${field} باید متنی باشد.`, { code: 'INVALID_TYPE' });
  }
  const trimmed = value.trim().replace(/\s+/g, ' ');
  if (trimmed.length > max) {
    throw new EndpointError(`فیلد ${field} خیلی بلند است (بیش حد ${max} کاراکتر).`, {
      code: 'FIELD_TOO_LONG',
    });
  }
  return trimmed;
}

export function sanitizeUrl(value, { required = false, field = 'url' } = {}) {
  const v = sanitizeString(value, { max: MAX_URL, required, field });
  if (!v) return '';
  try {
    const u = new URL(v);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      throw new Error('bad protocol');
    }
    return u.toString();
  } catch {
    throw new EndpointError(`فیلد ${field} یک لینک معتبر نیست.`, { code: 'INVALID_URL' });
  }
}

export function sanitizeInteger(value, { required = false, field = 'id', min, max } = {}) {
  if (value == null) {
    if (required) throw new EndpointError(`فیلد ${field} الزامی است.`, { code: 'MISSING_FIELD' });
    return null;
  }
  const n = Number(value);
  if (!Number.isFinite(n) || !Number.isInteger(n)) {
    throw new EndpointError(`فیلد ${field} باید عدد صحیح باشد.`, { code: 'INVALID_INTEGER' });
  }
  if (min !== undefined && n < min) {
    throw new EndpointError(`فیلد ${field} نمی‌تواند کمتر از ${min} باشد.`, { code: 'VALUE_TOO_LOW' });
  }
  if (max !== undefined && n > max) {
    throw new EndpointError(`فیلد ${field} نمی‌تواند بیشتر از ${max} باشد.`, { code: 'VALUE_TOO_HIGH' });
  }
  return n;
}

export function sanitizeJson(value, { required = false, field = 'data', defaultValue = null } = {}) {
  if (value == null) {
    if (required) throw new EndpointError(`فیلد ${field} الزامی است.`, { code: 'MISSING_FIELD' });
    return defaultValue;
  }
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      throw new EndpointError(`فیلد ${field} JSON معتبر نیست.`, { code: 'INVALID_JSON' });
    }
  }
  if (typeof value === 'object' && !Array.isArray(value)) return value;
  throw new EndpointError(`فیلد ${field} باید یک شیء باشد.`, { code: 'INVALID_TYPE' });
}

export function requireOneOf(value, allowed, { field = 'field' } = {}) {
  if (!allowed.includes(value)) {
    throw new EndpointError(`مقدار فیلد ${field} معتبر نیست.`, { code: 'INVALID_ENUM' });
  }
  return value;
}
