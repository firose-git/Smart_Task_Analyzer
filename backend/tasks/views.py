# placeholder views.py
import json
from django.http import JsonResponse, HttpResponseBadRequest
from django.views.decorators.csrf import csrf_exempt

from .scoring import compute_score
from .utils import parse_date


# ---------------------------------------------------------
#  CYCLE DETECTION (DFS)
# ---------------------------------------------------------

def detect_cycles(tasks_by_id):
    WHITE, GRAY, BLACK = 0, 1, 2
    color = {k: WHITE for k in tasks_by_id}
    cycles = []

    def dfs(u, stack):
        color[u] = GRAY
        stack.append(u)

        for v in tasks_by_id.get(u, []):
            if v not in color:
                continue

            if color[v] == GRAY:
                # found cycle
                cycle_start = stack.index(v)
                cycles.append(stack[cycle_start:] + [v])

            elif color[v] == WHITE:
                dfs(v, stack)

        color[u] = BLACK
        stack.pop()

    for node in list(tasks_by_id.keys()):
        if color[node] == WHITE:
            dfs(node, [])

    return cycles


# ---------------------------------------------------------
#  ANALYZE TASKS ENDPOINT
# ---------------------------------------------------------

@csrf_exempt
def analyze_tasks(request):
    if request.method != 'POST':
        return HttpResponseBadRequest('Only POST allowed')

    # Load JSON
    try:
        payload = json.loads(request.body.decode('utf-8'))
    except Exception:
        return HttpResponseBadRequest('Invalid JSON')

    tasks = payload.get('tasks') or []
    if not isinstance(tasks, list):
        return HttpResponseBadRequest('`tasks` must be a list')

    # Strategy weights
    strategy = payload.get('strategy', 'smart')

    weights_map = {
        'smart':    {'u': 0.35, 'i': 0.35, 'e': 0.2, 'd': 0.1},
        'fastest':  {'u': 0.1,  'i': 0.15, 'e': 0.7, 'd': 0.05},
        'impact':   {'u': 0.15, 'i': 0.75, 'e': 0.05, 'd': 0.05},
        'deadline': {'u': 0.7,  'i': 0.15, 'e': 0.1, 'd': 0.05},
    }

    weights = weights_map.get(strategy, weights_map['smart'])

    # Normalize IDs
    id_map = {}
    for idx, t in enumerate(tasks):
        tid = str(t.get('id') or t.get('task_id') or idx)
        id_map[tid] = t

    # Build adjacency list for cycle detection
    adj = {
        tid: [str(x) for x in (id_map.get(tid, {}).get('dependencies') or [])]
        for tid in id_map
    }

    # Detect cycles
    cycles = detect_cycles(adj)

    # Compute scoring results
    results = []
    for idx, t in enumerate(tasks):

        tid = str(t.get('id') or t.get('task_id') or idx)
        due = parse_date(t.get('due_date'))

        # Compute reverse dependency count
        num_blocked = sum(1 for deps in adj.values() if tid in deps)

        # Prepare normalized task data for scoring
        data = {
            'id': tid,
            'title': t.get('title') or f'task-{tid}',
            'due_date': due,
            'estimated_hours': t.get('estimated_hours', 4),
            'importance': t.get('importance', 5),
            'dependencies': t.get('dependencies', []),
            'num_blocked': num_blocked,
        }

        score_obj = compute_score(data, weights=weights)

        results.append({
            'id': tid,
            'title': data['title'],
            'due_date': data['due_date'].isoformat() if data['due_date'] else None,
            'estimated_hours': data['estimated_hours'],
            'importance': data['importance'],
            'dependencies': data['dependencies'],
            'score': score_obj['score'],
            'priority': score_obj['priority'],
            'explanation': score_obj['explanation'],
            'validated': True,
        })

    # Sort tasks by score (descending)
    results_sorted = sorted(results, key=lambda x: x['score'], reverse=True)

    return JsonResponse({'tasks': results_sorted, 'cycles': cycles}, safe=False)


# ---------------------------------------------------------
#  SUGGEST TASKS (TOP 3)
# ---------------------------------------------------------

def suggest_tasks(request):
    """
    GET /api/tasks/suggest/?tasks=[JSON_ARRAY]
    OR return empty if no tasks
    """
    qs = request.GET.get('tasks')
    tasks = []

    if qs:
        try:
            tasks = json.loads(qs)
        except Exception:
            tasks = []

    if not tasks:
        return JsonResponse({'suggestions': []})

    # Reuse analyze_tasks logic internally
    payload = {'tasks': tasks, 'strategy': 'smart'}

    class FakeRequest:
        method = 'POST'
        body = json.dumps(payload).encode('utf-8')

    analysis_response = analyze_tasks(FakeRequest)
    data = json.loads(analysis_response.content)

    top3 = data.get('tasks', [])[:3]

    suggestions = [
        {
            'id': t['id'],
            'title': t['title'],
            'score': t['score'],
            'why': t['explanation']
        }
        for t in top3
    ]

    return JsonResponse({'suggestions': suggestions})
