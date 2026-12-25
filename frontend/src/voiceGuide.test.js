import assert from 'node:assert/strict'
import test from 'node:test'
import { buildVoiceResponse } from './voiceGuide.js'

const question = {
  q: 'What is 2 + 2?',
  hint: 'Start at 2 and count two more.',
  steps: ['Start at 2.', 'Count two more.'],
  explain: '2 + 2 = 4.',
  simpleExplain: 'Two plus two makes four.'
}

test('voice helper answers bounded learning prompts without revealing answers early', () => {
  assert.equal(buildVoiceResponse('Can I have a hint?', question), question.hint)
  assert.equal(buildVoiceResponse('Please repeat the question', question), question.q)
  assert.match(buildVoiceResponse('What is the answer?', question), /Try choosing an answer first/)
  assert.equal(buildVoiceResponse('Explain a step', question, true), question.explain)
  assert.equal(buildVoiceResponse("I don't understand", question), `That’s okay. ${question.hint}`)
  assert.equal(buildVoiceResponse('Can you explain it another way?', question, true), `Let’s try a simpler explanation. ${question.simpleExplain}`)
})
