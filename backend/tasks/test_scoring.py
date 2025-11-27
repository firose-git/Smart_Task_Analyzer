import unittest
from datetime import date, timedelta

from tasks import scoring


class ScoringUnitTests(unittest.TestCase):

    def test_dependency_multiplier_cap(self):
        # With many blockers multiplier should be capped at 1.5
        m = scoring.dependency_multiplier(1000)
        self.assertLessEqual(m, 1.5)
        self.assertGreaterEqual(m, 1.0)

    def test_urgency_score_variations(self):
        today = date.today()
        self.assertEqual(scoring.urgency_score(today - timedelta(days=1), today), 1.0)
        self.assertEqual(scoring.urgency_score(today, today), 1.0)
        self.assertAlmostEqual(scoring.urgency_score(today + timedelta(days=2), today), 0.9)
        self.assertAlmostEqual(scoring.urgency_score(today + timedelta(days=7), today), 0.7)
        self.assertAlmostEqual(scoring.urgency_score(today + timedelta(days=40), today), 0.2)
        self.assertAlmostEqual(scoring.urgency_score(None, today), 0.5)

    def test_effort_score_boundaries(self):
        self.assertEqual(scoring.effort_score(0.5), 1.0)
        self.assertEqual(scoring.effort_score(2), 0.8)
        self.assertEqual(scoring.effort_score(6), 0.5)
        self.assertEqual(scoring.effort_score(20), 0.2)

    def test_compute_score_ranking(self):
        today = date.today()
        # urgent small task
        task1 = {
            'due_date': (today + timedelta(days=1)).isoformat(),
            'importance': 9,
            'estimated_hours': 1,
            'num_blocked': 0,
        }
        # later large task
        task2 = {
            'due_date': (today + timedelta(days=30)).isoformat(),
            'importance': 5,
            'estimated_hours': 16,
            'num_blocked': 0,
        }
        r1 = scoring.compute_score(task1, today=today)
        r2 = scoring.compute_score(task2, today=today)
        self.assertGreater(r1['score'], r2['score'])

    def test_compute_score_dependency_boost(self):
        today = date.today()
        base_task = {
            'due_date': (today + timedelta(days=7)).isoformat(),
            'importance': 5,
            'estimated_hours': 4,
            'num_blocked': 0,
        }
        blocked_task = dict(base_task)
        blocked_task['num_blocked'] = 3

        r_base = scoring.compute_score(base_task, today=today)
        r_block = scoring.compute_score(blocked_task, today=today)
        self.assertGreater(r_block['score'], r_base['score'])


if __name__ == '__main__':
    unittest.main()
