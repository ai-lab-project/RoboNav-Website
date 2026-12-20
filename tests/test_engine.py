"""Tests exercise the actual Python used by the website."""
import ast
import heapq
import math
import random
import sys
import time
import unittest
from collections import deque
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "public/python"))
import robonav


def bfs_cost(grid, start, goal):
    """Independent breadth-first reference for shortest unit-cost routes."""
    queue = deque([(tuple(start), 0)])
    seen = {tuple(start)}
    while queue:
        pos, d = queue.popleft()
        if pos == tuple(goal):
            return d
        for neighbor in robonav.get_neighbors(pos, grid):
            if neighbor not in seen:
                seen.add(neighbor)
                queue.append((neighbor, d + 1))
    return None


class TestRoboNav(unittest.TestCase):
    def test_original_default_parity(self):
        # Import only the supplied function declarations, not its notebook UI code.
        source = (Path(__file__).resolve().parents[1] / "original/original_group_project.py").read_text()
        module = ast.parse(source)
        functions = [n for n in module.body if isinstance(n, ast.FunctionDef) and n.name in
                     {"manhattan", "euclidean", "get_neighbors", "greedy_best_first_search", "a_star_search"}]
        namespace = {"heapq":heapq, "math":math, "random":random, "time":time, "ROWS":18, "COLS":18}
        # Original source indexes NumPy-style grid[r, c], so supply a small compatible adapter.
        class Grid:
            def __init__(self, grid):
                self.grid=grid
            def __getitem__(self, pos):
                r,c=pos
                return self.grid[r][c]
        exec(compile(ast.Module(body=functions, type_ignores=[]), "<original>", "exec"), namespace)
        spec=robonav.create_solvable_grid()
        for name in ["greedy_best_first_search", "a_star_search"]:
            expected=namespace[name](Grid(spec["grid"]),spec["start"],spec["goal"])
            actual=getattr(robonav,name)(spec["grid"],spec["start"],spec["goal"])
            for field in ["path","cost","nodes","frontier"]:
                self.assertEqual(expected[field],actual[field],(name,field))
            self.assertEqual(expected["explored"],set(actual["explored"]))

    def test_a_star_is_shortest_with_both_heuristics(self):
        for seed in range(12):
            spec=robonav.create_solvable_grid(18,18,.23,seed)
            expected=bfs_cost(spec["grid"],spec["start"],spec["goal"])
            for heuristic in ["manhattan","euclidean"]:
                result=robonav.a_star_search(spec["grid"],spec["start"],spec["goal"],heuristic)
                self.assertEqual(result["cost"],expected)
                self.assertEqual(result["path"][0],spec["start"])
                self.assertEqual(result["path"][-1],spec["goal"])
                for a,b in zip(result["path"],result["path"][1:]):
                    self.assertIn(b,robonav.get_neighbors(a,spec["grid"]))

    def test_blocked_grid(self):
        grid=[[0,1,0],[1,1,1],[0,1,0]]
        outputs=robonav.compare(grid,(0,0),(2,2))
        for o in outputs.values():
            self.assertEqual(o["path"],[])
            self.assertIsNone(o["cost"])

    def test_empty_map(self):
        spec=robonav.dispatch({"action":"generate","kind":"empty","rows":12,"cols":12})
        outputs=robonav.compare(spec["grid"],spec["start"],spec["goal"])
        for o in outputs.values():
            self.assertEqual(o["cost"],22)

    def test_identity(self):
        for fn in [robonav.a_star_search,robonav.greedy_best_first_search]:
            result=fn([[0,0],[0,0]],(0,0),(0,0))
            self.assertEqual(result["cost"],0)
            self.assertEqual(result["path"],[(0,0)])

if __name__=="__main__":
    unittest.main()
