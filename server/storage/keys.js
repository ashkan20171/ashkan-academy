import path from 'node:path'

export function normalizeStorageKey(key) {
  if (typeof key !== 'string' || !key || key.length > 512 || key.includes('\\\\') || key.startsWith('/')) {
    throw new TypeError('Invalid storage key.')
  }
  const parts = key.split('/')
  if (parts.some(part => !part || part === '.' || part === '..' || !/^[a-zA-Z0-9._-]+$/.test(part))) {
    throw new TypeError('Invalid storage key.')
  }
  return parts.join('/')
}

export function resolveStoragePath(root, key) {
  const safeKey = normalizeStorageKey(key)
  const base = path.resolve(root)
  const target = path.resolve(base, safeKey)
  if (!target.startsWith(base + path.sep)) throw new TypeError('Invalid storage path.')
  return target
}
