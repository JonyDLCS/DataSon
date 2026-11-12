from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass
class ValidationReport:
    dataset: str
    passed: bool = True
    rows_processed: int = 0
    rows_valid: int = 0
    rows_flagged: int = 0
    flags: list[dict[str, Any]] = field(default_factory=list)

    @property
    def pass_rate(self) -> float:
        if self.rows_processed == 0:
            return 0.0
        return self.rows_valid / self.rows_processed

    def to_dict(self) -> dict[str, Any]:
        return {
            "dataset": self.dataset,
            "passed": self.passed and self.rows_flagged == 0,
            "rows_processed": self.rows_processed,
            "rows_valid": self.rows_valid,
            "rows_flagged": self.rows_flagged,
            "pass_rate": round(self.pass_rate, 4),
            "flags": self.flags[:100],
        }


def flag(report: ValidationReport, rule: str, detail: str, row: Any | None = None) -> None:
    report.rows_flagged += 1
    report.passed = False
    report.flags.append({"rule": rule, "detail": detail, "row": row})
