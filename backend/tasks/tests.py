# placeholder tests.py
from django.test import TestCase, Client
import json
from datetime import date, timedelta

class TaskAnalyzerTests(TestCase):

    def setUp(self):
        self.client = Client()

    def test_analyze_basic(self):
        task1 = {
            "id": "1",
            "title": "Urgent Small",
            "due_date": (date.today() + timedelta(days=1)).isoformat(),
            "estimated_hours": 2,
            "importance": 8
        }
        task2 = {
            "id": "2",
            "title": "Later Large",
            "due_date": (date.today() + timedelta(days=7)).isoformat(),
            "estimated_hours": 12,
            "importance": 5
        }

        response = self.client.post(
            "/api/tasks/analyze/",
            json.dumps({"tasks": [task1, task2]}),
            content_type="application/json"
        )

        self.assertEqual(response.status_code, 200)
        data = json.loads(response.content)
        self.assertTrue(len(data["tasks"]) == 2)
