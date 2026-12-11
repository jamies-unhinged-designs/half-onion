/**
 * The Content Security Policy written into the built page: the app may load
 * only its own files and talk to nothing else. A build with household sync
 * switched on may also run libsodium's WebAssembly and talk to its relay.
 * Hosting must also send `frame-ancestors 'none'` as a header (a meta tag cannot).
 */
export function contentSecurityPolicy(sync: boolean, relay: string): string {
  const connect = ["'self'"];
  if (sync) connect.push(new URL(relay).origin);
  return [
    "default-src 'self'",
    `script-src 'self'${sync ? " 'wasm-unsafe-eval'" : ''}`,
    "style-src 'self'",
    "img-src 'self' data: blob:",
    `connect-src ${connect.join(' ')}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join('; ');
}
