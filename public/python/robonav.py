"""RoboNav search engine, shared by the website and standalone notebook.

Adapted from the supplied 18 x 18 GBFS vs A* Python project.
The heap ordering, four-direction movement, and unit step cost are retained.
The website uses lists instead of NumPy arrays so the engine needs no packages.
"""
import heapq
import math
import random
import time


# Step 1: Estimate the remaining distance between a cell and the goal.
def manhattan(a, b):
    return abs(a[0] - b[0]) + abs(a[1] - b[1])


def euclidean(a, b):
    return math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2)


def get_heuristic(name):
    if name == "euclidean":
        return euclidean
    if name == "manhattan":
        return manhattan
    raise ValueError("Unknown heuristic.")


# Step 2: Generate the grid. 0 means free, 1 means obstacle.
def create_grid(rows=18, cols=18, density=0.18, seed=42, start=None, goal=None):
    if not (2 <= rows <= 50 and 2 <= cols <= 50):
        raise ValueError("Grid dimensions must be between 2 and 50.")
    if not 0 <= density <= 0.6:
        raise ValueError("Obstacle density must be between 0 and 60%.")
    start = (0, 0) if start is None else tuple(start)
    goal = (rows - 1, cols - 1) if goal is None else tuple(goal)
    # Local random state gives the same grid as random.seed(seed)
    # without changing global random state in other notebook cells.
    rng = random.Random(seed)
    grid = [[0 for c in range(cols)] for r in range(rows)]
    for r in range(rows):
        for c in range(cols):
            if (r, c) != start and (r, c) != goal:
                if rng.random() < density:
                    grid[r][c] = 1
    return grid


# Step 3: Only consider valid, non-obstacle neighbours.
def get_neighbors(position, grid):
    r, c = position
    directions = [(-1, 0), (1, 0), (0, -1), (0, 1)]
    neighbors = []
    for dr, dc in directions:
        nr = r + dr
        nc = c + dc
        if 0 <= nr < len(grid) and 0 <= nc < len(grid[0]):
            if grid[nr][nc] == 0:
                neighbors.append((nr, nc))
    return neighbors


def validate_grid(grid, start, goal):
    if not grid or not grid[0] or len(grid) > 50 or len(grid[0]) > 50:
        raise ValueError("Invalid grid dimensions.")
    if any(len(row) != len(grid[0]) for row in grid):
        raise ValueError("Grid must be rectangular.")
    if any(cell not in (0, 1) for row in grid for cell in row):
        raise ValueError("Grid cells must contain 0 or 1.")
    for name, p in (("Start", start), ("Goal", goal)):
        if len(p) != 2 or not (0 <= p[0] < len(grid) and 0 <= p[1] < len(grid[0])):
            raise ValueError(name + " is outside the grid.")
        if grid[p[0]][p[1]]:
            raise ValueError(name + " cannot be an obstacle.")


def reconstruct_path(came_from, goal):
    path = []
    if goal in came_from:
        current = goal
        while current is not None:
            path.append(current)
            current = came_from[current]
        path.reverse()
    return path


def result(algorithm, path, explored, order, max_frontier, start_time):
    # The supplied code reports unique explored nodes and maximum heap size.
    # The extra 'order' field makes search playback chronological.
    return {
        "algorithm": algorithm,
        "path": path,
        "explored": sorted(explored),
        "order": order,
        "nodes": len(explored),
        "frontier": max_frontier,
        "time": (time.perf_counter() - start_time) * 1000,
        "cost": len(path) - 1 if path else None,
    }


# Step 4: GBFS selects the node with the smallest heuristic h(n).
def greedy_best_first_search(grid, start, goal, heuristic="manhattan"):
    start, goal = tuple(start), tuple(goal)
    validate_grid(grid, start, goal)
    h = get_heuristic(heuristic)
    start_time = time.perf_counter()

    frontier = []
    heapq.heappush(frontier, (h(start, goal), start))
    came_from = {start: None}
    explored = set()
    order = []
    max_frontier = 1

    while frontier:
        _, current = heapq.heappop(frontier)
        if current in explored:
            continue
        explored.add(current)
        order.append(current)
        if current == goal:
            break

        for neighbor in get_neighbors(current, grid):
            if neighbor not in came_from:
                came_from[neighbor] = current
                priority = h(neighbor, goal)
                heapq.heappush(frontier, (priority, neighbor))

        max_frontier = max(max_frontier, len(frontier))

    path = reconstruct_path(came_from, goal)
    return result("GBFS", path, explored, order, max_frontier, start_time)


# Step 5: A* selects the node with the smallest f(n) = g(n) + h(n).
def a_star_search(grid, start, goal, heuristic="manhattan"):
    start, goal = tuple(start), tuple(goal)
    validate_grid(grid, start, goal)
    h = get_heuristic(heuristic)
    start_time = time.perf_counter()

    frontier = []
    heapq.heappush(frontier, (h(start, goal), 0, start))
    came_from = {start: None}
    g_score = {start: 0}
    explored = set()
    order = []
    max_frontier = 1
    counter = 0

    while frontier:
        f, _, current = heapq.heappop(frontier)
        if current in explored:
            continue

        explored.add(current)
        order.append(current)
        if current == goal:
            break

        for neighbor in get_neighbors(current, grid):
            new_cost = g_score[current] + 1

            if new_cost < g_score.get(neighbor, float("inf")):
                g_score[neighbor] = new_cost
                came_from[neighbor] = current
                if neighbor in explored:
                    explored.remove(neighbor)

                counter += 1
                f_score = new_cost + h(neighbor, goal)
                heapq.heappush(frontier, (f_score, counter, neighbor))

        max_frontier = max(max_frontier, len(frontier))

    path = reconstruct_path(came_from, goal)
    return result("A*", path, explored, order, max_frontier, start_time)


# Step 6: Generate a solvable random grid as in the supplied project.
# Begin with the requested seed and try subsequent seeds if necessary.
def create_solvable_grid(rows=18, cols=18, density=0.18, seed=0):
    start = (0, 0)
    goal = (rows - 1, cols - 1)
    for attempt in range(100):
        actual_seed = seed + attempt
        grid = create_grid(rows, cols, density, actual_seed, start, goal)
        test = a_star_search(grid, start, goal)
        if test["path"]:
            return {"grid": grid, "start": start, "goal": goal, "seed": actual_seed}
    # Report failure honestly rather than silently replacing the environment.
    raise ValueError("No solvable map found after 100 attempts. Lower obstacle density.")


# A handcrafted sample where the goal is reachable but greedy may take a detour.
def demo_grid(rows=18, cols=18):
    if rows < 10 or cols < 10:
        raise ValueError("The demonstration grid needs at least 10 rows and columns.")
    grid = [[0] * cols for _ in range(rows)]
    # The wall forces navigation through a gap rather than directly to the goal.
    for r in range(1, rows - 2):
        grid[r][cols // 2] = 1
    grid[rows // 3][cols // 2] = 0
    for c in range(2, cols // 2):
        grid[rows // 2][c] = 1
    for c in range(cols // 2 + 2, cols - 1):
        grid[rows // 2 + 2][c] = 1
    return {"grid": grid, "start": (0, 0), "goal": (rows - 1, cols - 1), "seed": None}


def compare(grid, start, goal, heuristic="manhattan"):
    return {
        "greedy": greedy_best_first_search(grid, start, goal, heuristic),
        "astar": a_star_search(grid, start, goal, heuristic),
    }


# Browser requests are ordinary Python function calls through Pyodide.
# No separate JavaScript implementation of GBFS or A* is used.
def dispatch(request):
    action = request["action"]
    if action == "generate":
        rows = request.get("rows", 18)
        cols = request.get("cols", 18)
        if request.get("kind") == "demo":
            return demo_grid(rows, cols)
        if request.get("kind") == "empty":
            return {"grid": create_grid(rows, cols, 0), "start": (0, 0), "goal": (rows-1, cols-1), "seed": None}
        return create_solvable_grid(rows, cols, request.get("density", 0.18), request.get("seed", 0))
    if action == "compare":
        return compare(request["grid"], request["start"], request["goal"], request.get("heuristic", "manhattan"))
    raise ValueError("Unknown action.")
