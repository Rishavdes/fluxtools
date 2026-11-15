/** Additive URL selection. No network retries and no authentication-state migration.
 * Call from existing URL helpers with their ORIGINAL expression as legacyBase.
 * Keep the official production URL in the caller; this helper does not replace it.
 * Env values are public build-time settings: never put secrets in VITE_*.
 */
export function isLoopbackHost(hostname = '') {
  return ['localhost', '127.0.0.1', '::1', '[::1]'].includes(hostname.toLowerCase());
}

export function resolveBridgeBase({
  legacyBase,
  path = '/api',
  hostname = typeof window === 'undefined' ? '' : window.location.hostname,
  localBase = '',
  localEnabled = true,
} = {}) {
  if (!['/api', '/v1'].includes(path)) throw new Error('Unsupported bridge API prefix');
  if (localEnabled && isLoopbackHost(hostname)) {
    // Empty localBase selects the existing Vite same-origin proxy, not the official server.
    return `${localBase.replace(/\/+$/, '')}${path}`;
  }
  if (typeof legacyBase !== 'string') throw new Error('Original bridge base must be provided');
  return legacyBase;
}
