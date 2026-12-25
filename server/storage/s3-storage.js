import { normalizeStorageKey } from './keys.js'
import fs from 'node:fs'
import { pipeline } from 'node:stream/promises'

export class S3Storage {
  constructor({ client, commands, bucket, publicBaseUrl = '' }) {
    if (!client || !commands || !bucket) throw new TypeError('S3 storage requires a client, commands and bucket.')
    this.client = client
    this.commands = commands
    this.bucket = bucket
    this.publicBaseUrl = publicBaseUrl.replace(/\/$/, '')
  }

  async putObject(key, body, options = {}) {
    const safeKey = normalizeStorageKey(key)
    if (!Buffer.isBuffer(body)) throw new TypeError('Storage body must be a Buffer.')
    const result = await this.client.send(new this.commands.PutObjectCommand({
      Bucket: this.bucket, Key: safeKey, Body: body, ContentType: options.contentType,
      CacheControl: options.cacheControl, Metadata: options.metadata,
    }))
    return { key: safeKey, size: body.length, etag: result.ETag || null }
  }

  async getObject(key) {
    const safeKey = normalizeStorageKey(key)
    try {
      const result = await this.client.send(new this.commands.GetObjectCommand({ Bucket: this.bucket, Key: safeKey }))
      if (!result.Body) return null
      if (typeof result.Body.transformToByteArray === 'function') return Buffer.from(await result.Body.transformToByteArray())
      const chunks = []
      for await (const chunk of result.Body) chunks.push(Buffer.from(chunk))
      return Buffer.concat(chunks)
    } catch (error) {
      if (error?.name === 'NoSuchKey' || error?.$metadata?.httpStatusCode === 404) return null
      throw error
    }
  }

  async deleteObject(key) {
    const safeKey = normalizeStorageKey(key)
    await this.client.send(new this.commands.DeleteObjectCommand({ Bucket: this.bucket, Key: safeKey }))
    return true
  }

  async statObject(key) {
    const safeKey = normalizeStorageKey(key)
    try {
      const result = await this.client.send(new this.commands.HeadObjectCommand({ Bucket: this.bucket, Key: safeKey }))
      return { key: safeKey, size: Number(result.ContentLength || 0), lastModified: result.LastModified || null, etag: result.ETag || null }
    } catch (error) {
      if (error?.name === 'NotFound' || error?.name === 'NoSuchKey' || error?.$metadata?.httpStatusCode === 404) return null
      throw error
    }
  }


  async putFile(key, sourcePath, options = {}) {
    const safeKey = normalizeStorageKey(key)
    const result = await this.client.send(new this.commands.PutObjectCommand({
      Bucket: this.bucket, Key: safeKey, Body: fs.createReadStream(sourcePath),
      ContentType: options.contentType, CacheControl: options.cacheControl, Metadata: options.metadata,
    }))
    const stat = await fs.promises.stat(sourcePath)
    return { key: safeKey, size: stat.size, etag: result.ETag || null }
  }

  async getObjectStream(key, range = null) {
    const safeKey = normalizeStorageKey(key)
    try {
      const result = await this.client.send(new this.commands.GetObjectCommand({
        Bucket: this.bucket, Key: safeKey,
        ...(range ? { Range: `bytes=${range.start}-${range.end}` } : {}),
      }))
      return { stream: result.Body, size: Number(result.ContentLength || 0), lastModified: result.LastModified || null }
    } catch (error) {
      if (error?.name === 'NoSuchKey' || error?.name === 'NotFound' || error?.$metadata?.httpStatusCode === 404) return null
      throw error
    }
  }

  async getObjectToFile(key, destination) {
    const object = await this.getObjectStream(key)
    if (!object) return false
    await pipeline(object.stream, fs.createWriteStream(destination))
    return true
  }


  async listObjects(prefix = '') {
    const safePrefix = prefix ? normalizeStorageKey(prefix.replace(/\/$/, '')) + '/' : ''
    const output = []
    let ContinuationToken
    do {
      const result = await this.client.send(new this.commands.ListObjectsV2Command({
        Bucket: this.bucket, Prefix: safePrefix, ContinuationToken,
      }))
      for (const item of result.Contents || []) {
        if (item.Key) output.push({ key: item.Key, size: Number(item.Size || 0), lastModified: item.LastModified || null })
      }
      ContinuationToken = result.IsTruncated ? result.NextContinuationToken : undefined
    } while (ContinuationToken)
    return output
  }

  async getPublicUrl(key) {
    const safeKey = normalizeStorageKey(key)
    return this.publicBaseUrl ? `${this.publicBaseUrl}/${safeKey.split('/').map(encodeURIComponent).join('/')}` : null
  }
}
