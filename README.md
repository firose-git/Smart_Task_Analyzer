# task-analyzer

This repository contains a lightweight task priority analyzer (Django backend). The project scores tasks by combining urgency, importance, estimated effort, and a dependency multiplier so teams can focus on the most impactful items.

**Setup Instructions**

- **Install dependencies:**

```powershell
cd backend
pip install -r requirements.txt
```

- **Run the development server:**

```powershell
cd backend; python manage.py runserver
```

- **Run tests (all tests):**

```powershell
cd backend; python manage.py test
```

The `requirements.txt` is in the `backend` folder. The backend is a Django app; adjust the Python executable/virtual environment as needed.

**Algorithm Explanation**

The priority scoring algorithm balances four factors: urgency (U), importance (I), effort (E), and dependency multiplier (D). Each factor is mapped to a normalized score in 0..1 (except D, which is a multiplier >=1) and combined with configurable weights to compute a final score.

Urgency measures how soon a task is due. If no due date is supplied the algorithm assumes mid-level urgency. Past or due-today tasks score highest (1.0), tasks due within a few days score near the top (0.9), a week away lowers the urgency, and long-term tasks score lowest. This mapping keeps the function simple and deterministic without relying on complex decay curves.

Importance is expected as a 1–10 input and is linearly normalized onto a 0–1 range. This keeps the meaning intuitive: a 10 maps to 1.0 and a 1 maps to 0.0. If the input is missing or invalid a default of 5 is used.

Effort uses the estimated hours to prefer quick wins. Short tasks (<=1 hour) get the highest effort score (treated as easiest), medium tasks are mid-range, and long tasks decline in score. The algorithm therefore favors tasks that can be completed quickly (higher score) while still allowing long but urgent/important tasks to be prioritized when appropriate.

The dependency multiplier slightly increases the task score when it blocks other work. It converts the number of blocked tasks into a multiplier (1.0 + 0.1 * n) with an upper cap (default 1.5). This means tasks that unblock additional work get a boost, but not unbounded influence.

Final score computation: a weighted sum raw = w_u * U + w_i * I + w_e * E, then score = min(maxCap, raw * D). The result is rounded and mapped to a priority label: Low / Medium / High. The scoring function also returns a short explanation (e.g., "very urgent, quick task, blocks 2 tasks") to aid human review.

This design favors interpretability and stability over machine-learned complexity: it is robust for small teams and easy to tune via the weight parameters.

**Design Decisions & Trade-offs**

- **Deterministic rules vs ML**: I chose a rule-based scoring approach for transparency, ease of debugging, and low operational overhead. A learned model could adapt to historical outcomes but would require labeled data and extra infra.
- **Simple mappings**: Urgency and effort use step functions rather than continuous decay to keep behavior obvious to users. This trades some granularity for clarity.
- **Dependency cap**: The multiplier has an upper bound to avoid runaway priority for tasks that appear to block many items; this prevents gaming or noisy inputs from dominating scheduling.
- **Defaults for missing data**: Defaults (e.g., importance=5, estimated_hours=4) keep the system working with incomplete inputs, but they also mean missing data can mute a task's apparent priority.

**Unit Tests Added**

- I added unit tests for the scoring logic in `backend/tasks/test_scoring.py`. These tests exercise `urgency_score`, `dependency_multiplier`, and `compute_score` across edge cases (past due, near-term, long-term, large blockers) to ensure stable behavior.

To run only the scoring tests:

```powershell
cd backend; python manage.py test tasks.test_scoring
```

**Time Breakdown (approximate)**

- Algorithm design and reading code: 1.5 hours
- Implement README explanation and setup: 0.5 hours
- Add unit tests and small test cases: 1.0 hour
- Review, wording, and final edits: 0.5 hours

**Bonus Challenges Attempted**

- Basic unit testing and edge-case coverage for scoring functions.
- No additional features (e.g., ML-based ranking, UI enhancements) were implemented in this iteration.

**Future Improvements**

- Add persistent history and calibration: collect outcomes (which tasks were completed and when) and tune weights or train a model.
- Add a small admin UI to adjust weights dynamically and preview changes.
- Replace step mappings with smoothly varying functions (sigmoid/decay) for finer-grained ranking when needed.
- Add more comprehensive integration tests for the API endpoints and a small benchmark suite.

If you want, I can run or extend the test coverage, add a minimal API example, or create a small demo script that scores sample tasks from `frontend/index.html`.

# task-analyzer


