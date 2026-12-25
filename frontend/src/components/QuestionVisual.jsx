export function QuestionVisual({ visual }) {
  if (!visual) return null

  let illustration
  if (visual.kind === 'groups') {
    illustration = (
      <div className="visual-groups">
        {visual.groups.map((group, groupIndex) => (
          <div className="visual-group" key={groupIndex}>
            {group.map((item, itemIndex) => <span key={itemIndex}>{item}</span>)}
          </div>
        ))}
      </div>
    )
  } else if (visual.kind === 'fraction') {
    illustration = (
      <div className="visual-fraction">
        {Array.from({ length: visual.segments }, (_, index) => (
          <span className={index < visual.filled ? 'fraction-filled' : ''} key={index} />
        ))}
      </div>
    )
  } else {
    illustration = (
      <div className={`visual-items visual-items-${visual.kind}`}>
        {visual.items.map((item, index) => (
          <div className="visual-item" key={index}>
            <span>{item.symbol || item}</span>
            {item.label && <small>{item.label}</small>}
          </div>
        ))}
      </div>
    )
  }

  return (
    <figure className="question-visual">
      <div className="visual-stage" role="img" aria-label={visual.alt}>{illustration}</div>
      <figcaption>{visual.caption}</figcaption>
    </figure>
  )
}

export function AnswerVisual({ option, question, index }) {
  const numericValue = Number(option)
  const barWidth = Number.isFinite(numericValue)
    ? `${Math.max(14, Math.min(100, numericValue * 4))}%`
    : null
  const picture = question.optionImages?.[index]

  return (
    <span className="answer-picture" aria-hidden="true">
      {barWidth
        ? <span className="answer-picture-bar" style={{ width: barWidth }} />
        : picture || '◇'}
    </span>
  )
}
