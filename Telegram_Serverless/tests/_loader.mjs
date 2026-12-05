/**
 * MiroNime — offline import hook for tests.
 *
 * Intercepts `sdk`, `sdk/db`, `sdk/api`, `sdk/fetch` specifiers so the
 * tgcloud modules (which import only from 'sdk' / 'sdk/db') can run under
 * plain Node without the Telegram Serverless runtime.
 *
 * Run with: node --experimental-loader tests/_loader.mjs tests/<x>.test.mjs
 */

const MOCK_URL = new URL('./_sdk-mock.js', import.meta.url).href;

export async function resolve(specifier, context, nextResolve) {
  if (specifier === 'sdk' || specifier === 'sdk/db' || specifier === 'sdk/api' || specifier === 'sdk/fetch') {
    return { url: MOCK_URL, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}
