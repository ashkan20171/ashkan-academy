const LEVELS = new Set(['debug', 'info', 'warn', 'error'])
const SENSITIVE_KEY = /(authorization|cookie|password|secret|token|api.?key|email|body|query|headers)/i

export function normalizeLogContext(context = {}) {
  const output = {}
  for (const [key, value] of Object.entries(context || {})) {
    if (SENSITIVE_KEY.test(key)) continue
    if (value === null || ['string', 'number', 'boolean'].includes(typeof value)) {
      output[key] = typeof value === 'string' ? value.slice(0, 500) : value
    }
  }
  return output
}

export function createLogRecord(level, event, context = {}, timestamp = new Date().toISOString()) {
  const safeLevel = LEVELS.has(level) ? level : 'info'
  return {
    timestamp,
    level: safeLevel,
    service: 'ashkan-academy-api',
    event: String(event || 'application.event').slice(0, 120),
    ...normalizeLogContext(context),
  }
}

export function createLogger(write = (line, level) => {
  const method = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log
  method(line)
}) {
  return {
    log(level, event, context = {}) {
      const record = createLogRecord(level, event, context)
      write(JSON.stringify(record), record.level)
      return record
    },
    info(event, context) { return this.log('info', event, context) },
    warn(event, context) { return this.log('warn', event, context) },
    error(event, context) { return this.log('error', event, context) },
    debug(event, context) { return this.log('debug', event, context) },
  }
}

export function buildHealthPayload({ databaseOk, uptimeSeconds = 0, nodeVersion = process.version } = {}) {
  const ok = Boolean(databaseOk)
  return {
    status: ok ? 'ok' : 'degraded',
    service: 'ashkan-academy-api',
    checks: { database: ok ? 'ok' : 'error' },
    runtime: { node: nodeVersion },
    uptimeSeconds: Math.max(0, Math.floor(Number(uptimeSeconds) || 0)),
  }
}
