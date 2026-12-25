import { LocalStorage } from './local-storage.js'
import { S3Storage } from './s3-storage.js'

let storagePromise
export function getStorage() {
  if (!storagePromise) storagePromise = createStorage()
  return storagePromise
}

export async function createStorage(env = process.env) {
  const driver = String(env.STORAGE_DRIVER || 'local').toLowerCase()
  if (driver === 'local') return new LocalStorage(env.UPLOAD_DIR || './uploads')
  if (driver !== 's3') throw new Error(`Unsupported STORAGE_DRIVER: ${driver}`)
  const required = ['S3_BUCKET', 'S3_REGION', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY']
  const missing = required.filter(key => !String(env[key] || '').trim())
  if (missing.length) throw new Error(`Missing S3 configuration: ${missing.join(', ')}`)
  const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadObjectCommand, ListObjectsV2Command } = await import('@aws-sdk/client-s3')
  const client = new S3Client({
    region: env.S3_REGION,
    endpoint: env.S3_ENDPOINT || undefined,
    forcePathStyle: String(env.S3_FORCE_PATH_STYLE || 'false').toLowerCase() === 'true',
    credentials: { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY },
  })
  return new S3Storage({
    client,
    commands: { PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadObjectCommand, ListObjectsV2Command },
    bucket: env.S3_BUCKET,
    publicBaseUrl: env.S3_PUBLIC_BASE_URL || '',
  })
}
export { LocalStorage, S3Storage }
export { normalizeStorageKey, resolveStoragePath } from './keys.js'
