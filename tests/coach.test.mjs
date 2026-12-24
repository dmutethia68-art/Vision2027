import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

let server, coach
before(async () => {
  server = await createServer({ configFile: false, appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false },
    optimizeDeps: { noDiscovery: true, include: [] } })
  coach = await server.ssrLoadModule('/src/components/coachClient.ts')
})
after(async () => { await server?.close() })

test('only the requested local model enables the coach', () => {
  assert.equal(coach.hasLocalCoachModel(null), false)
  assert.equal(coach.hasLocalCoachModel({ models: [{ name: 'qwen3:4b', remote_model: 'cloud' }] }), false)
  assert.equal(coach.hasLocalCoachModel({ models: [{ name: 'qwen3:4b' }] }), true)
})

test('planner goals are included only with permission and omit descriptions', () => {
  const goals = [{ title: 'Read', description: 'Private notes', category: 'Learning', priority: 'High',
    timeframe: 'Monthly', deadline: '2027-01-31', progress: 20, done: false }]
  assert.doesNotMatch(coach.coachInstructions(goals, false), /Read|Private notes/)
  assert.match(coach.coachInstructions(goals, true), /Read/)
  assert.doesNotMatch(coach.coachInstructions(goals, true), /Private notes/)
})

test('chat sends the local model and returns its response', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'http://localhost:11434/api/chat')
    const body = JSON.parse(options.body)
    assert.equal(body.model, 'qwen3:4b')
    assert.equal(body.stream, false)
    assert.equal(body.messages[0].role, 'system')
    assert.equal(body.messages[1].content, 'Hello')
    return { ok: true, json: async () => ({ message: { content: 'Hello back' } }) }
  }
  try {
    assert.equal(await coach.askLocalCoach([{ role: 'user', content: 'Hello' }], 'Instructions', new AbortController().signal), 'Hello back')
  } finally { globalThis.fetch = originalFetch }
})



