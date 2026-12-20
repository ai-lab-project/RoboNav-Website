"""Produce a standalone, self-contained notebook from the website's engine."""
import json
from pathlib import Path

core=Path('public/python/robonav.py').read_text()
cells=[]
def md(text):
    cells.append({"cell_type":"markdown","metadata":{},"source":text.splitlines(True)})
def code(text):
    cells.append({"cell_type":"code","execution_count":None,"metadata":{},"outputs":[],"source":text.splitlines(True)})

md("# RoboNav Website | Robot Navigation with GBFS and A*\n\nThe same Python search engine used by the website. Run cells in order. The grid represents free cells with 0 and obstacles with 1. The website runs these functions in the browser using Pyodide.\n")
# Keep the exact website engine together as one executable cell to avoid dependency ordering.
md("## 1. Python search engine\nThe engine contains grid generation, four-neighbour movement, both heuristics, GBFS, A*, and performance measurements.\n")
code(core)
md("## 2. Generate one solvable environment and run both algorithms\nBoth searches use the same map and endpoints. The original settings are 18 × 18, 18% obstacle density and a seed search starting at 0.\n")
code("""import numpy as np
import matplotlib.pyplot as plt
import matplotlib.animation as animation
import pandas as pd
from matplotlib.colors import ListedColormap
from matplotlib.patches import Circle, FancyBboxPatch
from IPython.display import HTML, display

spec = create_solvable_grid(rows=18, cols=18, density=0.18, seed=0)
grid, start, goal = spec["grid"], spec["start"], spec["goal"]
outputs = compare(grid, start, goal)

print("Grid dimensions:", len(grid), "x", len(grid[0]))
print("Actual seed:", spec["seed"])
print("Start:", start, "Goal:", goal)
print("Obstacles:", sum(sum(row) for row in grid))
""")
md("## 3. Compare the performance metrics\nExecution time is measured for this run only; it changes between devices and runs.\n")
code("""comparison = pd.DataFrame([
    {
        "Algorithm": output["algorithm"],
        "Path Cost": output["cost"],
        "Nodes Expanded": output["nodes"],
        "Maximum Frontier": output["frontier"],
        "Execution Time (ms)": round(output["time"], 3)
    }
    for output in outputs.values()
])
display(comparison)
""")
md("## 4. Visualize the two searches\nDark navy: free cell; slate: obstacle; muted teal: explored; cyan: final route; green S: start; gold G: goal.\n")
code("""from matplotlib.patches import Patch

COLORS = ["#142535", "#43566B", "#244B5E", "#55E1E4", "#78CAA2", "#E2B967"]
LABELS = ["Free cell", "Obstacle", "Explored", "Final route", "Start", "Goal"]

def visualize_result(ax, output):
    image = np.array(grid, dtype=int)
    for row, col in output["explored"]:
        image[row, col] = 2
    for row, col in output["path"]:
        image[row, col] = 3
    image[start] = 4
    image[goal] = 5

    ax.imshow(image, cmap=ListedColormap(COLORS), vmin=0, vmax=5)
    ax.set_title(output["algorithm"] + " | Cost: " + str(output["cost"]))
    ax.text(start[1], start[0], "S", ha="center", va="center", color="#08202A", weight="bold")
    ax.text(goal[1], goal[0], "G", ha="center", va="center", color="#08202A", weight="bold")
    ax.set_xticks(np.arange(-0.5, len(grid[0]), 1), minor=True)
    ax.set_yticks(np.arange(-0.5, len(grid), 1), minor=True)
    ax.grid(which="minor", color="#08131F", linewidth=0.5)
    ax.tick_params(which="minor", bottom=False, left=False)

fig, axes = plt.subplots(1, 2, figsize=(10, 5))
visualize_result(axes[0], outputs["greedy"])
visualize_result(axes[1], outputs["astar"])
fig.legend(handles=[Patch(facecolor=c, label=l) for c,l in zip(COLORS,LABELS)],
           loc="lower center", ncol=3)
fig.tight_layout(rect=(0, 0.10, 1, 1))
plt.show()
""")
md("## 5. Animate the A* robot along its path\nThe robot follows the actual path returned by the Python search. The HTML controls let you play, pause and step through its movement.\n")
code("""def animate_robot(output):
    path = output["path"]
    if not path:
        print("No valid path is available.")
        return

    fig, ax = plt.subplots(figsize=(6, 6))
    visualize_result(ax, output)
    ax.set_title("A* Robot Movement")

    # Draw the robot on the start cell.
    robot = FancyBboxPatch((start[1]-0.30, start[0]-0.30), 0.60, 0.60,
                           boxstyle="round,pad=0.01,rounding_size=0.11",
                           facecolor="#EFFCFF", edgecolor="#08131F", lw=1.2, zorder=5)
    ax.add_patch(robot)
    eye1 = Circle((start[1]-0.12, start[0]-0.05), 0.065, color="#16384A", zorder=6)
    eye2 = Circle((start[1]+0.12, start[0]-0.05), 0.065, color="#16384A", zorder=6)
    ax.add_patch(eye1)
    ax.add_patch(eye2)
    trail, = ax.plot([], [], color="#EFFCFF", lw=1.7, zorder=4)

    def update(frame):
        r, c = path[frame]
        robot.set_bounds(c-0.30, r-0.30, 0.60, 0.60)
        eye1.center = (c-0.12, r-0.05)
        eye2.center = (c+0.12, r-0.05)
        trail.set_data([p[1] for p in path[:frame+1]], [p[0] for p in path[:frame+1]])
        ax.set_title("Goal reached!" if frame == len(path)-1 else "Robot step " + str(frame))
        return robot, eye1, eye2, trail

    ani = animation.FuncAnimation(fig, update, frames=len(path), interval=180, repeat=False, blit=False)
    plt.close(fig)
    display(HTML(ani.to_jshtml(fps=6, default_mode="once")))

animate_robot(outputs["astar"])
""")
nb={"cells":cells,"metadata":{"kernelspec":{"display_name":"Python 3","language":"python","name":"python3"},"language_info":{"name":"python","version":"3.10"}},"nbformat":4,"nbformat_minor":5}
# Notebook cell IDs make the JSON conform to nbformat 4.5.
for i,c in enumerate(nb["cells"]): c["id"]=f"robonav-{i:02d}"
Path('notebooks/RoboNav_Website.ipynb').write_text(json.dumps(nb,indent=2))
