# ============================================================
# ROBOT NAVIGATION AI PROJECT
# GBFS vs A* SEARCH WITH ROBOT MOVEMENT ANIMATION
# ============================================================

# PART 1: IMPORT LIBRARIES

import numpy as np
import matplotlib.pyplot as plt
import matplotlib.animation as animation
import heapq
import math
import time
import random
import pandas as pd

from matplotlib.patches import Circle
from IPython.display import HTML, display

print("Libraries imported successfully!")


# ============================================================
# PART 2: CREATE GRID ENVIRONMENT
# ============================================================

ROWS = 18
COLS = 18
OBSTACLE_DENSITY = 0.18
RANDOM_SEED = 42

START = (0, 0)
GOAL = (ROWS - 1, COLS - 1)

def create_grid():

    random.seed(RANDOM_SEED)

    grid = np.zeros((ROWS, COLS), dtype=int)

    for r in range(ROWS):
        for c in range(COLS):

            if (r, c) != START and (r, c) != GOAL:

                if random.random() < OBSTACLE_DENSITY:
                    grid[r, c] = 1

    return grid


# ============================================================
# PART 3: HEURISTIC FUNCTIONS
# ============================================================

def manhattan(a, b):

    return abs(a[0] - b[0]) + abs(a[1] - b[1])


def euclidean(a, b):

    return math.sqrt(
        (a[0] - b[0])**2 +
        (a[1] - b[1])**2
    )


# ============================================================
# PART 4: GET VALID NEIGHBOURS
# ============================================================

def get_neighbors(position, grid):

    r, c = position

    directions = [
        (-1, 0),
        (1, 0),
        (0, -1),
        (0, 1)
    ]

    neighbors = []

    for dr, dc in directions:

        nr = r + dr
        nc = c + dc

        if 0 <= nr < ROWS and 0 <= nc < COLS:

            if grid[nr, nc] == 0:

                neighbors.append((nr, nc))

    return neighbors


# ============================================================
# PART 5: GREEDY BEST-FIRST SEARCH
# ============================================================

def greedy_best_first_search(grid, start, goal):

    start_time = time.perf_counter()

    frontier = []

    heapq.heappush(
        frontier,
        (manhattan(start, goal), start)
    )

    came_from = {start: None}

    explored = set()

    max_frontier = 1

    while frontier:

        _, current = heapq.heappop(frontier)

        if current in explored:
            continue

        explored.add(current)

        if current == goal:
            break

        for neighbor in get_neighbors(current, grid):

            if neighbor not in came_from:

                came_from[neighbor] = current

                priority = manhattan(neighbor, goal)

                heapq.heappush(
                    frontier,
                    (priority, neighbor)
                )

        max_frontier = max(
            max_frontier,
            len(frontier)
        )

    path = []

    if goal in came_from:

        current = goal

        while current is not None:

            path.append(current)

            current = came_from[current]

        path.reverse()

    execution_time = (
        time.perf_counter() - start_time
    ) * 1000

    return {
        "algorithm": "GBFS",
        "path": path,
        "explored": explored,
        "nodes": len(explored),
        "frontier": max_frontier,
        "time": execution_time,
        "cost": len(path) - 1 if path else None
    }


# ============================================================
# PART 6: A* SEARCH
# ============================================================

def a_star_search(grid, start, goal):

    start_time = time.perf_counter()

    frontier = []

    heapq.heappush(
        frontier,
        (manhattan(start, goal), 0, start)
    )

    came_from = {start: None}

    g_score = {start: 0}

    explored = set()

    max_frontier = 1

    counter = 0

    while frontier:

        f, _, current = heapq.heappop(frontier)

        if current in explored:
            continue

        if current == goal:
            explored.add(current)
            break

        explored.add(current)

        for neighbor in get_neighbors(current, grid):

            new_cost = g_score[current] + 1

            if new_cost < g_score.get(
                neighbor, float("inf")
            ):

                g_score[neighbor] = new_cost

                came_from[neighbor] = current

                if neighbor in explored:
                    explored.remove(neighbor)

                counter += 1

                f_score = (
                    new_cost +
                    manhattan(neighbor, goal)
                )

                heapq.heappush(
                    frontier,
                    (f_score, counter, neighbor)
                )

        max_frontier = max(
            max_frontier,
            len(frontier)
        )

    path = []

    if goal in came_from:

        current = goal

        while current is not None:

            path.append(current)

            current = came_from[current]

        path.reverse()

    execution_time = (
        time.perf_counter() - start_time
    ) * 1000

    return {
        "algorithm": "A*",
        "path": path,
        "explored": explored,
        "nodes": len(explored),
        "frontier": max_frontier,
        "time": execution_time,
        "cost": len(path) - 1 if path else None
    }


# ============================================================
# PART 7: GENERATE A SOLVABLE GRID
# ============================================================

print("\nGenerating obstacle-filled environment...")

for seed in range(100):

    RANDOM_SEED = seed

    grid = create_grid()

    test = a_star_search(
        grid,
        START,
        GOAL
    )

    if test["path"]:
        break

print("Grid generated successfully!")
print("Start position:", START)
print("Goal position:", GOAL)
print("Number of obstacles:", np.sum(grid))


# ============================================================
# PART 8: RUN BOTH ALGORITHMS
# ============================================================

print("\nRunning GBFS...")

gbfs_result = greedy_best_first_search(
    grid, START, GOAL
)

print("GBFS completed!")

print("\nRunning A*...")

astar_result = a_star_search(
    grid, START, GOAL
)

print("A* completed!")


# ============================================================
# PART 9: PERFORMANCE COMPARISON
# ============================================================

comparison = pd.DataFrame([

    {
        "Algorithm": "GBFS",
        "Path Cost": gbfs_result["cost"],
        "Nodes Expanded": gbfs_result["nodes"],
        "Maximum Frontier": gbfs_result["frontier"],
        "Execution Time (ms)": round(
            gbfs_result["time"], 3
        )
    },

    {
        "Algorithm": "A*",
        "Path Cost": astar_result["cost"],
        "Nodes Expanded": astar_result["nodes"],
        "Maximum Frontier": astar_result["frontier"],
        "Execution Time (ms)": round(
            astar_result["time"], 3
        )
    }

])

print("\n========== ALGORITHM COMPARISON ==========\n")

display(comparison)


# ============================================================
# PART 10: VISUALIZE BOTH ALGORITHMS
# ============================================================

def visualize_result(ax, result, title):

    ax.imshow(
        grid,
        cmap="Greys",
        interpolation="nearest"
    )

    for r, c in result["explored"]:

        if (r, c) != START and (r, c) != GOAL:

            ax.scatter(
                c, r,
                color="#facc15",
                s=15
            )

    if result["path"]:

        ax.plot(
            [p[1] for p in result["path"]],
            [p[0] for p in result["path"]],
            color="#a855f7",
            linewidth=3
        )

    ax.scatter(
        START[1], START[0],
        color="#22c55e",
        s=150,
        label="START"
    )

    ax.scatter(
        GOAL[1], GOAL[0],
        color="#ef4444",
        s=150,
        label="GOAL"
    )

    ax.set_title(
        title,
        color="white",
        fontsize=14,
        fontweight="bold"
    )

    ax.set_xticks([])
    ax.set_yticks([])

    ax.set_facecolor("#111827")


fig, axes = plt.subplots(
    1, 2,
    figsize=(14, 6)
)

fig.patch.set_facecolor("#0b1120")

visualize_result(
    axes[0],
    gbfs_result,
    "GREEDY BEST-FIRST SEARCH"
)

visualize_result(
    axes[1],
    astar_result,
    "A* SEARCH"
)

plt.tight_layout()
plt.show()


# ============================================================
# PART 11: ROBOT MOVEMENT ANIMATION
# ============================================================

def animate_robot(grid, start, goal, result):

    path = result["path"]

    if not path:

        print("No path found!")
        return None

    rows, cols = grid.shape

    fig, ax = plt.subplots(
        figsize=(9, 8)
    )

    fig.patch.set_facecolor("#0b1120")

    ax.set_facecolor("#111c30")

    # Create grid background

    colors = np.zeros(
        (rows, cols, 3)
    )

    colors[:] = [0.10, 0.17, 0.27]

    colors[grid == 1] = [
        0.02, 0.035, 0.065
    ]

    # Show explored cells

    for r, c in result["explored"]:

        if grid[r, c] == 0:

            colors[r, c] = [
                0.12, 0.30, 0.42
            ]

    ax.imshow(colors)

    # Grid lines

    ax.set_xticks(
        np.arange(-0.5, cols, 1),
        minor=True
    )

    ax.set_yticks(
        np.arange(-0.5, rows, 1),
        minor=True
    )

    ax.grid(
        which="minor",
        color="#475569",
        linewidth=0.6
    )

    ax.tick_params(
        left=False,
        bottom=False,
        labelleft=False,
        labelbottom=False
    )

    ax.set_title(
        "AUTONOMOUS ROBOT NAVIGATION",
        color="#38bdf8",
        fontsize=19,
        fontweight="bold",
        pad=20
    )

    # Draw complete route

    ax.plot(
        [p[1] for p in path],
        [p[0] for p in path],
        "--",
        color="#a855f7",
        linewidth=2,
        alpha=0.7
    )

    # START and GOAL

    ax.scatter(
        start[1], start[0],
        color="#22c55e",
        s=220,
        edgecolors="white",
        linewidths=1.5,
        label="START",
        zorder=5
    )

    ax.scatter(
        goal[1], goal[0],
        color="#ef4444",
        s=220,
        edgecolors="white",
        linewidths=1.5,
        label="GOAL",
        zorder=5
    )

    # Create robot

    robot = Circle(
        (start[1], start[0]),
        radius=0.28,
        facecolor="#38bdf8",
        edgecolor="white",
        linewidth=2,
        zorder=10
    )

    ax.add_patch(robot)

    # Robot eyes

    eye1 = Circle(
        (start[1] - 0.09, start[0] - 0.05),
        0.04,
        color="#082f49",
        zorder=11
    )

    eye2 = Circle(
        (start[1] + 0.09, start[0] - 0.05),
        0.04,
        color="#082f49",
        zorder=11
    )

    ax.add_patch(eye1)
    ax.add_patch(eye2)

    # Robot antenna

    antenna, = ax.plot(
        [],
        [],
        color="#facc15",
        linewidth=3,
        zorder=12
    )

    # Movement trail

    trail, = ax.plot(
        [],
        [],
        color="#22d3ee",
        linewidth=3,
        zorder=8
    )

    # Direction indicator

    direction, = ax.plot(
        [],
        [],
        color="#facc15",
        linewidth=2,
        zorder=12
    )

    # Status display

    status = ax.text(
        0.02,
        1.02,
        "ROBOT INITIALIZING...",
        transform=ax.transAxes,
        color="#67e8f9",
        fontsize=12,
        fontweight="bold"
    )

    # Smooth movement between cells

    smooth_path = []

    steps = 4

    if len(path) == 1:

        smooth_path = [
            (path[0][1], path[0][0])
        ]

    else:

        for i in range(len(path) - 1):

            r1, c1 = path[i]

            r2, c2 = path[i + 1]

            for j in range(steps):

                t = j / steps

                x = c1 + (c2 - c1) * t

                y = r1 + (r2 - r1) * t

                smooth_path.append((x, y))

        smooth_path.append(
            (path[-1][1], path[-1][0])
        )

    # Update robot position

    def update(frame):

        x, y = smooth_path[frame]

        # Move robot

        robot.center = (x, y)

        eye1.center = (
            x - 0.09,
            y - 0.05
        )

        eye2.center = (
            x + 0.09,
            y - 0.05
        )

        # Antenna movement

        antenna.set_data(
            [x, x],
            [y - 0.25, y - 0.42]
        )

        # Draw movement trail

        trail.set_data(
            [p[0] for p in smooth_path[:frame + 1]],
            [p[1] for p in smooth_path[:frame + 1]]
        )

        # Robot direction

        if frame < len(smooth_path) - 1:

            nx, ny = smooth_path[frame + 1]

        else:

            nx, ny = x, y

        direction.set_data(
            [x, nx],
            [y, ny]
        )

        # Progress percentage

        progress = (
            (frame + 1) / len(smooth_path)
        ) * 100

        if frame == len(smooth_path) - 1:

            status.set_text(
                "MISSION COMPLETED - GOAL REACHED!"
            )

        else:

            status.set_text(
                f"ROBOT MOVING... {progress:.0f}%"
            )

        return (
            robot,
            eye1,
            eye2,
            antenna,
            trail,
            direction,
            status
        )

    # Create animation

    ani = animation.FuncAnimation(
        fig,
        update,
        frames=len(smooth_path),
        interval=100,
        blit=False,
        repeat=False
    )

    plt.close(fig)

    # Convert animation to HTML

    print("\nPreparing robot animation...")
    print("Please wait while the robot movement loads.")

    animation_html = ani.to_jshtml(
        fps=15,
        default_mode="once"
    )

    display(HTML(animation_html))

    return ani


# ============================================================
# PART 12: START ROBOT MOVEMENT USING A*
# ============================================================

print("\nStarting autonomous robot mission...")

robot_animation = animate_robot(
    grid,
    START,
    GOAL,
    astar_result
)


# ============================================================
# PART 13: PROJECT COMPLETED
# ============================================================

print("\n======================================")
print("ROBOT NAVIGATION PROJECT COMPLETED")
print("======================================")

print("Grid Size:", ROWS, "x", COLS)
print("Obstacle Density:", OBSTACLE_DENSITY * 100, "%")
print("Start:", START)
print("Goal:", GOAL)

print("GBFS Path Cost:", gbfs_result["cost"])
print("A* Path Cost:", astar_result["cost"])

print("\nBoth algorithms executed successfully!")
print("Robot navigation animation generated!")