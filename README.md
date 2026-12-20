---
title: RoboNav Website
emoji: 🤖
colorFrom: blue
colorTo: green
sdk: static
app_build_command: "npm ci --no-audit --no-fund && npm run build"
app_file: dist/index.html
fullWidth: true
---

# RoboNav Website

**[Open the live website](https://huggingface.co/spaces/RoboNav/AI-Lab-Project-Website)** · [GitHub source](https://github.com/ai-lab-project/RoboNav-Website)

An AI Lab project comparing Greedy Best-First Search (GBFS) and A* in a grid-based autonomous robot navigation environment.

## Project overview

The full program uses React and Three.js for the interface and the **actual Python search functions** for calculations. A web worker loads Pyodide, a browser-based Python runtime, then invokes `public/python/robonav.py`. The worker returns JSON results to React. This is not a JavaScript reimplementation of the algorithms, and it does not require a FastAPI backend, Vercel or a GPU service.

- Overview with a procedural, animated 3D robot
- Mission Control: interactive grid, selectable A*/GBFS, Manhattan/Euclidean heuristics, random maps, detour map, editable walls and endpoints
- 2D/3D simulator with automatic search and robot playback, speed, pause, timeline and reset
- Comparison Lab: the same map and heuristic, synchronized playback, path costs and explored nodes
- Standalone Jupyter Notebook included with source files

The theme uses dark navy surfaces and cyan routes. The grid legend labels free cells, obstacles, explored cells, route, start, goal and robot.

## Project files

| File | Purpose |
|---|---|
| public/python/robonav.py | Canonical Python engine used by the application |
| original/original_group_project.py | The supplied original Python code, preserved unchanged |
| notebooks/RoboNav_Website.ipynb | Standalone notebook with the exact same engine and Matplotlib/Pandas visualizations |
| src/App.jsx | React navigation, controls, simulation and comparison pages |
| src/GridView.jsx | Grid rendering, state and semantic colors |
| src/RobotScene.jsx | Procedural Three.js hero robot and 3D arena |
| public/engine-worker.js | Pyodide browser worker |
| tests/test_engine.py | Algorithm correctness and source parity tests |

The code adapts the supplied NumPy grid to native lists for the browser, supports variable grid dimensions and optional Euclidean heuristic, and adds ordered search events for playback. Default Manhattan GBFS and A* retain the original heap priority rules, tie-breaking and path reconstruction. Original code has not been replaced or modified.

## Run locally (Windows PowerShell or macOS/Linux)

Install Node.js 20 or newer first.

```sh
npm ci
npm run dev
```

Open the localhost URL printed in the terminal. It may take a few seconds for the Python runtime to initialize on the first load. All Python runtime files are automatically copied into the project during the build and are served locally, rather than fetched from a third-party CDN.

Run the built version locally:

```sh
npm run build
npm run preview
```

The generated `dist/` directory contains the complete static website, including the Python runtime and source. Serve it through HTTP; do not double-click index.html using file://, since browsers restrict workers and WebAssembly in that situation.

## Publishing the website

The GitHub source is maintained at https://github.com/ai-lab-project/RoboNav-Website.

The live website is hosted on the public Hugging Face Static Space at https://huggingface.co/spaces/RoboNav/AI-Lab-Project-Website.

For deployment, use the separately packaged prebuilt Static Space files. Upload the contents of that package (not the ZIP itself) into the root of the Space. Its README uses app_file: index.html, so no npm build, server, access token or GitHub Actions workflow is required.

Alternatively, the complete source tree may be uploaded to a Static Space; its README instructs Hugging Face to build dist/index.html. Use one approach, not both.

GitHub and Hugging Face are linked manually. If you update the code, rebuild and redeploy the updated website separately.

## Jupyter Notebook

```sh
python -m pip install -r requirements.txt
jupyter notebook notebooks/RoboNav_Website.ipynb
```

All search functions are embedded in the notebook, so it can also be taken separately from the repository. Matplotlib is used for notebook charts and the animation; Three.js performs website visualization instead. The original uploaded project stays in the original/ directory for comparison.

## Testing

```sh
npm run test:python
npm run build
```

The Python checks compare default path, cost, nodes and frontier with the supplied implementation, validate A* against BFS on multiple solvable maps, verify no-path, empty-map and start-equals-goal cases.

Metrics are actual Python timings and can vary from run to run and device to device.

The 3D rendering requires WebGL; where it is unavailable, the 2D grid remains usable.
