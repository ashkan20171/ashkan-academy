export function isSupportedNodeVersion(version) {
  const match = String(version).match(/^v?(\d+)\.(\d+)\.(\d+)/)
  if (!match) return false
  const major = Number(match[1])
  const minor = Number(match[2])
  if (major < 22) return false
  if (major === 22) return minor >= 0
  return major === 24 || major === 26
}

export function getRuntimeGuidance(version, platform = process.platform) {
  const match = String(version).match(/^v?(\d+)\.(\d+)\.(\d+)/)
  const major = match ? Number(match[1]) : NaN
  const windows = platform === 'win32'
  if (!Number.isFinite(major) || major < 22) {
    return {
      supported: false,
      title: 'Unsupported Node.js version',
      steps: [
        'Install Node.js 26.15.0 (the project baseline) or Node.js 24/22.',
        'Open a new terminal and confirm node --version.',
        'Run npm install, then npm run doctor.',
      ],
    }
  }
  if (![22, 24, 26].includes(major)) {
    return {
      supported: false,
      title: `Node.js ${major} is outside the validated project range`,
      steps: [
        'Use Node.js 26.15.0, Node.js 24 LTS, or Node.js 22 LTS.',
        ...(windows ? ['Close all terminals, open a new Command Prompt, and confirm node --version.'] : ['Open a new terminal and confirm node --version.']),
        'In the project folder run: npm install',
        'Then run: npm run doctor',
      ],
    }
  }
  return { supported: true, title: 'Node.js version is within the supported range', steps: [] }
}
