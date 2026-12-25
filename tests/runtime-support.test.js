import test from 'node:test'
import assert from 'node:assert/strict'
import { getRuntimeGuidance, isSupportedNodeVersion } from '../server/runtime-support.js'

test('supports the maintained Node.js lines including the requested 26.15 runtime', () => {
  for (const version of ['v22.0.0', 'v22.15.0', 'v24.0.0', 'v24.12.0', 'v26.0.0', 'v26.15.0']) {
    assert.equal(isSupportedNodeVersion(version), true, version)
  }
})

test('rejects unsupported or too-old Node.js versions', () => {
  for (const version of ['v18.20.0', 'v20.19.0', 'v21.7.0', 'v23.11.0', 'v25.0.0', 'v27.0.0', 'unknown']) {
    assert.equal(isSupportedNodeVersion(version), false, version)
  }
})

test('provides actionable guidance for unsupported Windows runtimes', () => {
  const guidance = getRuntimeGuidance('v27.0.0', 'win32')
  assert.equal(guidance.supported, false)
  assert.match(guidance.title, /outside the validated/)
  assert.ok(guidance.steps.some((step) => step.includes('Command Prompt')))
  assert.ok(guidance.steps.some((step) => step.includes('npm install')))
})

test('accepts Node.js 26.15 without recovery steps', () => {
  const guidance = getRuntimeGuidance('v26.15.0', 'win32')
  assert.equal(guidance.supported, true)
  assert.deepEqual(guidance.steps, [])
})
