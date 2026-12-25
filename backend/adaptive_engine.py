"""Transparent, conservative personalization rules; not a trained ML model."""

from collections import defaultdict
from statistics import mean

SUPPORTED_FORMATS = frozenset({"visual", "audio", "text", "interactive"})
MIN_FORMAT_RESULTS = 3
MIN_DIFFICULTY_RESULTS = 5
MIN_FORMAT_ADVANTAGE = 0.2
RECENT_WINDOW = 12


def analyze_learning(records, preferred_format="visual"):
    """Suggest a format and practice level from a learner's recorded outcomes."""
    records = list(records)
    if preferred_format not in SUPPORTED_FORMATS:
        preferred_format = "visual"

    if not records:
        return {
            "accuracy": None,
            "recommendation": preferred_format,
            "difficulty": "starter",
            "understanding": "not_enough_data",
            "next_action": "start_short_practice",
            "reason": (
                "There is not enough practice history yet. Begin with a short activity "
                "and adjust the format at any time."
            ),
            "sample_size": 0,
            "format_evidence": {},
            "feedback_evidence": {
                "sample_size": 0,
                "helpful": 0,
                "neutral": 0,
                "not_helpful": 0,
                "latest": None,
            },
            "method": "transparent_rules_v1",
        }

    def is_correct(record):
        return int(bool(record.get("correct", 0)))

    accuracy = 100 * mean(is_correct(record) for record in records)
    recent = records[-MIN_DIFFICULTY_RESULTS:]
    recent_accuracy = 100 * mean(is_correct(record) for record in recent)

    recent_format_records = records[-RECENT_WINDOW:]
    by_format = defaultdict(list)
    for record in recent_format_records:
        format_name = record.get("format") or preferred_format
        if format_name in SUPPORTED_FORMATS:
            by_format[format_name].append(is_correct(record))

    eligible = {
        format_name: results
        for format_name, results in by_format.items()
        if len(results) >= MIN_FORMAT_RESULTS
    }
    recommendation = preferred_format
    if len(eligible) >= 2 and preferred_format in eligible:
        best_format = max(
            eligible,
            key=lambda name: (mean(eligible[name]), name == preferred_format),
        )
        advantage = mean(eligible[best_format]) - mean(eligible[preferred_format])
        if best_format != preferred_format and advantage >= MIN_FORMAT_ADVANTAGE:
            recommendation = best_format
            format_reason = (
                f"{best_format.capitalize()} explanations had stronger recent results "
                f"({mean(eligible[best_format]):.0%} versus "
                f"{mean(eligible[preferred_format]):.0%} for the learner's chosen format)."
            )
        else:
            format_reason = (
                f"Results are not clearly stronger in another format; keeping the "
                f"learner's chosen {preferred_format} format."
            )
    else:
        format_reason = (
            f"There is not enough evidence to compare formats yet; keeping the "
            f"learner's chosen {preferred_format} format."
        )

    if len(records) < MIN_DIFFICULTY_RESULTS:
        difficulty = "starter"
        understanding = "not_enough_data"
        next_action = "start_short_practice"
        difficulty_reason = (
            f"Collect at least {MIN_DIFFICULTY_RESULTS} answers before changing question difficulty."
        )
    elif recent_accuracy >= 80:
        difficulty = "next_step"
        understanding = "building_confidence"
        next_action = "introduce_a_slightly_harder_question"
        difficulty_reason = (
            "Recent results show consistent success; a next-step question may be appropriate."
        )
    elif recent_accuracy <= 40:
        difficulty = "simplified"
        understanding = "needs_more_support"
        next_action = "try_a_simpler_explanation_and_guided_practice"
        difficulty_reason = (
            "Recent results suggest trying a simpler question with more support."
        )
    else:
        difficulty = "supported"
        understanding = "developing"
        next_action = "practice_with_an_example"
        difficulty_reason = "Recent results suggest continuing with supported practice."

    timed_results = [
        record.get("response_time")
        for record in recent
        if record.get("response_time") is not None
    ]
    timing_reason = ""
    if timed_results and mean(timed_results) > 90 and recent_accuracy < 80:
        next_action = "offer_a_short_break_or_step_by_step_support"
        timing_reason = (
            "Recent measured answer times exceeded 90 seconds while accuracy was below 80%; "
            "a short break or step-by-step support may help."
        )

    recent_feedback = [
        record.get("feedback")
        for record in records[-RECENT_WINDOW:]
        if record.get("feedback") in {"helpful", "neutral", "not_helpful"}
    ]
    feedback_counts = {
        feedback: recent_feedback.count(feedback)
        for feedback in ("helpful", "neutral", "not_helpful")
    }
    if len(recent_feedback) >= 2 and recent_feedback[-2:] == ["not_helpful", "not_helpful"]:
        next_action = "invite_the_learner_to_choose_another_format_or_support"
        feedback_reason = (
            "Recent learner feedback says the last explanations were not helpful; "
            "invite the learner to choose a different format or support."
        )
    elif recent_feedback and recent_feedback[-1] == "not_helpful":
        next_action = "offer_an_alternative_explanation"
        feedback_reason = (
            "The learner marked the latest explanation not helpful; offer an alternative."
        )
    elif recent_feedback and recent_feedback[-1] == "helpful":
        feedback_reason = "The learner marked the latest explanation helpful."
    else:
        feedback_reason = ""

    format_evidence = {
        format_name: {
            "attempts": len(results),
            "accuracy": round(100 * mean(results), 1),
            "enough_evidence": len(results) >= MIN_FORMAT_RESULTS,
        }
        for format_name, results in sorted(by_format.items())
    }
    return {
        "accuracy": round(accuracy, 1),
        "recent_accuracy": round(recent_accuracy, 1),
        "recommendation": recommendation,
        "difficulty": difficulty,
        "understanding": understanding,
        "next_action": next_action,
        "reason": " ".join(
            part
            for part in (format_reason, difficulty_reason, timing_reason, feedback_reason)
            if part
        ),
        "sample_size": len(records),
        "format_evidence": format_evidence,
        "feedback_evidence": {
            "sample_size": len(recent_feedback),
            **feedback_counts,
            "latest": recent_feedback[-1] if recent_feedback else None,
        },
        "method": "transparent_rules_v1",
    }
