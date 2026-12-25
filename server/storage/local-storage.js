import fs from 'node:fs/promises'
import path from 'node:path'
import { createReadStream, createWriteStream, constants } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { resolveStoragePath } from './keys.js'

export class LocalStorage {
  constructor(root = process.env.UPLOAD_DIR || './uploads') {
    this.root = path.resolve(root)
  }

  async putObject(key, body, options = {}) {
    if (!Buffer.isBuffer(body)) throw new TypeError('Storage body must be a Buffer.')
    const file = resolveStoragePath(this.root, key)
    await fs.mkdir(path.dirname(file), { recursive: true })
    await fs.writeFile(file, body, { flag: options.overwrite ? 'w' : 'wx', mode: 0o640 })
    return { key, size: body.length, etag: null }
  }

  async getObject(key) {
    try { return await fs.readFile(resolveStoragePath(this.root, key)) }
    catch (error) { if (error.code === 'ENOENT') return null; throw error }
  }

  async deleteObject(key) {
    try { await fs.unlink(resolveStoragePath(this.root, key)); return true }
    catch (error) { if (error.code === 'ENOENT') return false; throw error }
  }

  async statObject(key) {
    try {
      const stat = await fs.stat(resolveStoragePath(this.root, key))
      return stat.isFile() ? { key, size: stat.size, lastModified: stat.mtime } : null
    } catch (error) { if (error.code === 'ENOENT') return null; throw error }
  }


  async putFile(key, sourcePath, options = {}) {
    const file = resolveStoragePath(this.root, key)
    await fs.mkdir(path.dirname(file), { recursive: true })
    await fs.copyFile(sourcePath, file, options.overwrite === false ? constants.COPYFILE_EXCL : 0)
    return this.statObject(key)
  }

  async getObjectStream(key, range = null) {
    const file = resolveStoragePath(this.root, key)
    const stat = await this.statObject(key)
    if (!stat) return null
    return { stream: createReadStream(file, range || undefined), size: stat.size, lastModified: stat.lastModified }
  }

  async getObjectToFile(key, destination) {
    const source = resolveStoragePath(this.root, key)
    try { await pipeline(createReadStream(source), createWriteStream(destination)); return true }
    catch (error) { if (error.code === 'ENOENT') return false; throw error }
  }


  async listObjects(prefix = '') {
    const safePrefix = prefix ? prefix.replace(/\/$/, '') : ''
    if (safePrefix) resolveStoragePath(this.root, safePrefix)
    const start = safePrefix ? resolveStoragePath(this.root, safePrefix) : this.root
    const output = []
    const walk = async (directory, relative = '') => {
      let entries
      try { entries = await fs.readdir(directory, { withFileTypes: true }) }
      catch (error) { if (error.code === 'ENOENT') return; throw error }
      for (const entry of entries) {
        const child = relative ? `${relative}/${entry.name}` : entry.name
        const absolute = path.join(directory, entry.name)
        if (entry.isDirectory()) await walk(absolute, child)
        else if (entry.isFile()) {
          const key = safePrefix ? `${safePrefix}/${child}` : child
          const stat = await fs.stat(absolute)
          output.push({ key, size: stat.size, lastModified: stat.mtime })
        }
      }
    }
    await walk(start)
    return output
  }

  async getPublicUrl(key) {
    return `/api/public/media/${encodeURIComponent(key.split('/').at(-1))}`
  }
}
