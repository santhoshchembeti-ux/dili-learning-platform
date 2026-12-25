export function buildVoiceResponse(prompt, question, answerVisible = false) {
  const request = prompt.toLowerCase()

  if (/\b(confus(?:ed|ing)?|stuck|hard|don't understand|dont understand|another way|different way)\b/.test(request)) {
    if (answerVisible && question.simpleExplain) {
      return `Let’s try a simpler explanation. ${question.simpleExplain}`
    }
    return `That’s okay. ${question.hint || 'Let’s take one small step at a time.'}`
  }

  if (/\b(thank you|thanks)\b/.test(request)) {
    return 'You’re welcome. Take your time, and ask whenever you want another small step.'
  }

  if (/\b(read|repeat|listen|question)\b/.test(request)) {
    return question.q
  }

  if (/\b(hint|help|clue|start)\b/.test(request)) {
    return question.hint || 'Take a look at the picture and try one small step.'
  }

  if (/\b(step|explain|example|why)\b/.test(request)) {
    if (answerVisible) return question.explain
    return question.steps?.[0] || question.hint || 'Try one small step, then choose an answer.'
  }

  if (/\b(answer|correct)\b/.test(request) && !answerVisible) {
    return 'Try choosing an answer first. I can explain the steps after you check it.'
  }

  if (answerVisible) {
    return `You can ask for a hint or explanation. ${question.explain}`
  }

  return 'You can ask me to read the question, give a hint, or explain a first step.'
}
