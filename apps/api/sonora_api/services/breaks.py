from __future__ import annotations

import math


def quantile_breaks(values: list[float], n_classes: int = 5) -> list[float]:
    """Jenks-like simple quantile breaks for stable choropleth classes."""
    if not values:
        return [0, 1, 2, 3, 4, 5]
    sorted_vals = sorted(values)
    if len(sorted_vals) == 1:
        v = sorted_vals[0]
        return [v, v]

    breaks = [sorted_vals[0]]
    for i in range(1, n_classes):
        idx = min(len(sorted_vals) - 1, math.floor(i * len(sorted_vals) / n_classes))
        breaks.append(sorted_vals[idx])
    if breaks[-1] != sorted_vals[-1]:
        breaks.append(sorted_vals[-1])
    unique: list[float] = []
    for b in breaks:
        if not unique or b > unique[-1]:
            unique.append(b)
    return unique


def competition_ranks(values: list[float], reverse: bool = True) -> dict[float, int]:
    """Competition ranking: tied values share the same rank."""
    numeric = [v for v in values if v is not None]
    ordered = sorted(set(numeric), reverse=reverse)
    return {v: i + 1 for i, v in enumerate(ordered)}


def rank_value(value: float | None, values: list[float], reverse: bool = True) -> int | None:
    if value is None:
        return None
    ranks = competition_ranks(values, reverse=reverse)
    return ranks.get(value)
