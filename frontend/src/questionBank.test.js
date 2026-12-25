import assert from 'node:assert/strict'
import test from 'node:test'
import { getPracticeQuestions, questionBank, subjects } from './questionBank.js'

test('every subject has multiple original questions with answer, hints, and an illustration', () => {
  for (const subject of subjects) {
    const questions = questionBank.filter((question) => question.subject === subject)
    assert.ok(questions.length >= 2, `${subject} should have multiple questions`)
    for (const question of questions) {
      assert.ok(question.options.includes(question.answer), `${question.id} answer must be selectable`)
      assert.ok(question.hint && question.steps.length, `${question.id} needs guidance`)
      assert.ok(question.visual?.alt && question.visual?.caption, `${question.id} needs an accessible visual`)
    }
  }
})

test('difficulty selection stays within the requested subject', () => {
  for (const subject of subjects) {
    for (const difficulty of ['starter', 'supported', 'next_step', 'simplified']) {
      const questions = getPracticeQuestions(subject, difficulty)
      assert.ok(questions.length > 0, `${subject} should have questions for ${difficulty}`)
      assert.ok(questions.every((question) => question.subject === subject))
    }
  }
  assert.ok(getPracticeQuestions('Mathematics', 'next_step').every((question) => question.level === 'Growing'))
})
