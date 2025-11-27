# placeholder scoring.py
from datetime import date, datetime
from typing import Optional


def dependency_multiplier(num_blocks, cap=1.5):
	try:
		n = int(num_blocks)
	except Exception:
		n = 0
	return min(cap, 1.0 + 0.1 * max(0, n))


def urgency_score(due_date, today: Optional[date] = None):
	if today is None:
		today = date.today()

	if due_date is None:
		return 0.5

	if isinstance(due_date, str):
		try:
			due_date = date.fromisoformat(due_date)
		except Exception:
			return 0.5

	if isinstance(due_date, datetime):
		due_date = due_date.date()

	delta = (due_date - today).days
	if delta <= 0:
		return 1.0
	if delta <= 3:
		return 0.9
	if delta <= 7:
		return 0.7
	if delta <= 30:
		return 0.5
	return 0.2


def normalize_importance(val):
	try:
		v = float(val)
	except Exception:
		v = 5.0
	# Scale from 1..10 to 0..1
	return max(0.0, min(1.0, (v - 1.0) / 9.0))


def effort_score(hours):
	try:
		h = float(hours)
	except Exception:
		h = 4.0

	# Higher score == quicker/easier task
	if h <= 1:
		return 1.0
	if h <= 4:
		return 0.8
	if h <= 8:
		return 0.5
	return 0.2


def compute_score(task: dict, weights=None, today: Optional[date] = None):
	if weights is None:
		weights = {'u': 0.35, 'i': 0.35, 'e': 0.2, 'd': 0.1}

	due_date = task.get('due_date')
	U = urgency_score(due_date, today)
	I = normalize_importance(task.get('importance', 5))
	E = effort_score(task.get('estimated_hours', 4))
	D = dependency_multiplier(task.get('num_blocked', 0))

	raw = (
		weights.get('u', 0.35) * U
		+ weights.get('i', 0.35) * I
		+ weights.get('e', 0.2) * E
	)
	score = min(1.2, raw * D)
	score = round(score, 4)

	# Explanation
	reasons = []
	if U >= 0.9:
		reasons.append('very urgent')
	elif U >= 0.5:
		reasons.append('urgent')

	if I >= 0.8:
		reasons.append('high importance')
	elif I >= 0.5:
		reasons.append('moderate importance')

	if E >= 0.8:
		reasons.append('quick task')
	elif E < 0.3:
		reasons.append('long task')

	if D > 1.0:
		# approximate number of blocked tasks
		blocked_est = int((D - 1.0) / 0.1)
		reasons.append(f'blocks {blocked_est} tasks')

	explanation = ', '.join(reasons) if reasons else 'balanced factors'

	priority = 'Low'
	if score >= 0.85:
		priority = 'High'
	elif score >= 0.6:
		priority = 'Medium'

	return {'score': score, 'priority': priority, 'explanation': explanation}