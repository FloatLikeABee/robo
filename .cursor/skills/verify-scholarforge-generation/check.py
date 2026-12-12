#!/usr/bin/env python3
"""Check ScholarForge generation against the real functions. No network.

Bounds: review caps 1 and 2; each round is reject (score 0), approve (score 0),
or reject at the configured pass score. Plan strings: missing, "", "   ", "\\n",
and one non-blank plan. Other blanks and caps are outside this check.
"""

from __future__ import annotations

import itertools
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "bk"))

import src.scholar_forge_service as svc  # noqa: E402
from src.models import (  # noqa: E402
    ScholarForgeProfile,
    ScholarForgeSection,
    ScholarForgeStatus,
    ScholarForgeStructure,
)

FAILS: list[str] = []


def fail(title: str, steps: str) -> None:
    FAILS.append(title)
    print(f"FAIL {title}")
    print(steps.rstrip())
    print()


def project(**extra) -> ScholarForgeProfile:
    fields = dict(
        id="p",
        subject="gates",
        title="Gate note",
        short_intro="short",
        detailed_prompt="enough words for a check",
        status=ScholarForgeStatus.DRAFT,
    )
    fields.update(extra)
    return ScholarForgeProfile(**fields)


def section() -> ScholarForgeSection:
    return ScholarForgeSection(id="intro", title="Introduction", description="Open the claim.", order=1)


class _Writer:
    def stream(self, _prompt: str):
        yield "The claim is that a rejected paragraph stays unapproved."


class _ScriptJob:
    queue: list[str] = []
    extra: list[str] = []

    def __init__(self, role: str, prompt: str) -> None:
        self.role = role
        self.prompt = prompt
        self.result = None
        self.error = None
        self.model = "scripted"
        self.provider = "scripted"

    def start(self) -> None:
        if self.role != svc.ROLE_REVIEWER:
            self.result = "Revised sentence with the same claim."
            return
        if not _ScriptJob.queue:
            _ScriptJob.extra.append(self.role)
            self.error = RuntimeError("review script ran out")
            return
        self.result = _ScriptJob.queue.pop(0)

    def join(self, timeout: float | None = None) -> None:
        return None

    @property
    def alive(self) -> bool:
        return False


def run_paragraph(rounds: int, verdicts: list[tuple[bool, int]]) -> svc.ScholarForgeParagraphRecord:
    saved = (svc._LLMJob, svc.settings.scholar_forge_max_review_rounds)
    svc.settings.scholar_forge_max_review_rounds = rounds
    svc._LLMJob = _ScriptJob
    _ScriptJob.queue = [
        json.dumps(
            {
                "approved": approved,
                "quality_score": score,
                "issues": ["thin evidence"],
                "suggestions": ["name a source"],
                "summary": "hold",
            }
        )
        for approved, score in verdicts
    ]
    _ScriptJob.extra = []
    try:
        sec = section()
        list(
            svc._run_paragraph_pipeline(
                project(final_plan="Write the introduction from the claim."),
                sec,
                0,
                1,
                "",
                "",
                "",
                "",
                _Writer(),
            )
        )
        if _ScriptJob.extra:
            raise RuntimeError("paragraph pipeline asked for a review that was not scripted")
        return sec.paragraphs[-1]
    finally:
        svc._LLMJob, svc.settings.scholar_forge_max_review_rounds = saved


def check_approval() -> None:
    pass_score = svc.settings.scholar_forge_review_pass_score
    kinds = [(False, 0), (True, 0), (False, pass_score)]
    bad: list[str] = []
    held = 0
    for rounds in (1, 2):
        for verdicts in itertools.product(kinds, repeat=rounds):
            record = run_paragraph(rounds, list(verdicts))
            reviewer_said_yes = any(report.approved for report in record.reviews)
            marked = record.status == "approved" and bool(record.content and record.content.strip())
            if marked == reviewer_said_yes:
                held += 1
                continue
            shown = ", ".join(
                f"{'approved' if a else 'rejected'} score {s}" for a, s in verdicts
            )
            bad.append(
                f"cap {rounds}, verdicts [{shown}] -> "
                f"status {record.status!r}, reviewer approved={reviewer_said_yes}, "
                f"reviews={[(r.approved, r.quality_score) for r in record.reviews]}"
            )
    if bad:
        sample = bad[0]
        fail(
            "approved-iff-reviewer",
            "\n".join(
                [
                    "A paragraph ends approved with text exactly when a parsed review report has approved=True.",
                    "Harm: a paragraph the reviewer rejected is still stored as approved, so generation can finish and export it.",
                    "The pass score in src.config.scholar_forge_review_pass_score counts as approval. _parse_review_report sets approved when the score is at least that value.",
                    f"Holding sequences: {held}. Broken sequences: {len(bad)}.",
                    "Shortest break, in the code's words:",
                    "1. The writer streams a non-empty paragraph. No model is called.",
                    "2. The reviewer returns approved false and quality_score 0, once per round, until the cap (1, then the same at cap 2).",
                    "3. _parse_review_report leaves the report unapproved because 0 is below the pass score.",
                    "4. The loop does not break on report.approved.",
                    "5. After the loop, _run_paragraph_pipeline still sets record.content and record.status = \"approved\" (scholar_forge_service.py, the assignment after the review for-loop).",
                    f"First broken trace: {sample}",
                ]
            ),
        )
        return
    print(f"PASS approved-iff-reviewer ({held} sequences, caps 1 and 2)\n")


def check_plan_gate() -> None:
    calls: list[str] = []

    def probe(role: str):
        calls.append(role)
        raise RuntimeError("probe-stopped-before-write")

    saved = svc._resolve_role
    svc._resolve_role = probe
    structure = ScholarForgeStructure(document_title="Gate note", sections=[section()])
    cases = [
        ("no structure and no plan", dict(), False),
        ("structure, plan missing", dict(structure=structure, final_plan=None), False),
        ("no structure, plan text", dict(final_plan="Write the introduction from the claim."), False),
        ("structure, empty plan", dict(structure=structure, final_plan=""), False),
        ("structure, spaces", dict(structure=structure, final_plan="   "), False),
        ("structure, newline", dict(structure=structure, final_plan="\n"), False),
        ("structure, plan text", dict(structure=structure, final_plan="Write the introduction from the claim."), True),
    ]
    bad: list[str] = []
    try:
        for label, fields, should_call in cases:
            calls.clear()
            proj = project(**fields)
            lines = list(svc.stream_generate_document(proj, None))
            called = bool(calls)
            if called != should_call:
                bad.append(
                    f"{label}: writer resolve called={called}, wanted {should_call}, "
                    f"status={proj.status.value}, first={lines[0].strip() if lines else '(no line)'}"
                )
            if not should_call and proj.status != ScholarForgeStatus.DRAFT:
                bad.append(f"{label}: status moved to {proj.status.value} without a usable plan")
    finally:
        svc._resolve_role = saved
    if bad:
        only_blank = all(line.startswith("structure, spaces:") or line.startswith("structure, newline:") for line in bad)
        story = (
            [
                "Shortest break, in the code's words:",
                "1. The project has a structure and final_plan is three spaces (a newline-only plan does the same).",
                "2. The guard is `if not project.structure or not project.final_plan`. A string of spaces is truthy, so the guard does not return.",
                "3. stream_generate_document calls _resolve_role(\"writer\"). Status is still draft because the probe raises before status is set to generating.",
            ]
            if only_blank
            else [
                "The writer was resolved for a project that has no usable plan. The guard to read is `if not project.structure or not project.final_plan` in stream_generate_document.",
                f"First trace: {bad[0]}",
            ]
        )
        fail(
            "writer-only-after-real-plan",
            "\n".join(
                [
                    "stream_generate_document asks for the writer only when structure is set and final_plan has a non-whitespace character.",
                    "Harm: generation starts from a blank plan, or a missing plan, and can still be saved as a finished paper.",
                    "A usable plan in this check is one non-blank sentence. Blank strings tried: missing, empty, three spaces, and a newline.",
                    "The probe raises inside _resolve_role, so a refused plan never reaches web search, paragraphs, or PDF.",
                    *story,
                    *bad,
                ]
            ),
        )
        return
    print("PASS writer-only-after-real-plan (7 plan shapes)\n")


def main() -> int:
    print("ScholarForge generation check")
    print("code: bk/src/scholar_forge_service.py _run_paragraph_pipeline, stream_generate_document")
    print("route: bk/src/api.py generate_scholar_forge calls stream_generate_document and adds no second guard")
    print()
    try:
        check_approval()
        check_plan_gate()
    except Exception as exc:
        print(f"ERROR check could not run: {exc}")
        return 2
    if FAILS:
        print(f"{len(FAILS)} property failed: {', '.join(FAILS)}")
        return 1
    print("all properties hold")
    return 0


if __name__ == "__main__":
    sys.exit(main())
