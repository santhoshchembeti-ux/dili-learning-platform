import unittest

from adaptive_engine import analyze_learning


class AnalyzeLearningTests(unittest.TestCase):
    def test_no_history_respects_learner_choice(self):
        result = analyze_learning([], preferred_format="text")

        self.assertIsNone(result["accuracy"])
        self.assertEqual(result["recommendation"], "text")
        self.assertEqual(result["difficulty"], "starter")
        self.assertEqual(result["sample_size"], 0)

    def test_small_format_samples_do_not_override_preference(self):
        records = [
            {"correct": True, "format": "visual"},
            {"correct": False, "format": "text"},
        ]

        result = analyze_learning(records, preferred_format="text")

        self.assertEqual(result["recommendation"], "text")
        self.assertIn("not enough evidence", result["reason"].lower())

    def test_recommendation_requires_repeated_and_meaningful_difference(self):
        records = (
            [{"correct": True, "format": "visual"}] * 3
            + [{"correct": False, "format": "text"}] * 3
        )

        result = analyze_learning(records, preferred_format="text")

        self.assertEqual(result["recommendation"], "visual")
        self.assertEqual(result["sample_size"], 6)
        self.assertIn("stronger recent results", result["reason"])

    def test_similar_format_results_keep_learner_choice(self):
        records = (
            [{"correct": True, "format": "visual"}] * 2
            + [{"correct": False, "format": "visual"}]
            + [{"correct": True, "format": "text"}] * 2
            + [{"correct": False, "format": "text"}]
        )

        result = analyze_learning(records, preferred_format="text")

        self.assertEqual(result["recommendation"], "text")
        self.assertIn("not clearly stronger", result["reason"])

    def test_difficulty_waits_for_five_answers_and_uses_recent_results(self):
        too_few = analyze_learning([{"correct": True, "format": "visual"}] * 4)
        enough = analyze_learning(
            [{"correct": False, "format": "visual"}]
            + [{"correct": True, "format": "visual"}] * 5
        )

        self.assertEqual(too_few["difficulty"], "starter")
        self.assertEqual(enough["difficulty"], "next_step")

    def test_slow_recent_practice_suggests_a_break_without_labeling_the_learner(self):
        records = [
            {"correct": False, "format": "visual", "response_time": 120}
            for _ in range(5)
        ]

        result = analyze_learning(records)

        self.assertEqual(
            result["next_action"],
            "offer_a_short_break_or_step_by_step_support",
        )
        self.assertEqual(result["understanding"], "needs_more_support")
        self.assertEqual(result["method"], "transparent_rules_v1")


if __name__ == "__main__":
    unittest.main()
