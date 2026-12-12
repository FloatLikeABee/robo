---
name: verify-scholarforge-generation
description: Check ScholarForge document generation against the real Python functions. Use when a change touches stream_generate_document, _run_paragraph_pipeline, _parse_review_report, or the generate route, or when someone needs to know whether a paper can be written without a real plan or from a paragraph the reviewer rejected.
---

# Verify ScholarForge generation

ScholarForge writes an academic paper one paragraph at a time. Two promises matter:

- The writer runs only when the project has a structure and `final_plan` contains a non-whitespace character.
- A paragraph ends with status `approved` and non-empty text exactly when a parsed review report has `approved=True`.

A break of the first starts a paper from a blank plan. A break of the second stores a rejected paragraph as approved, and `stream_generate_document` keeps any paragraph whose status is `approved` and whose content is non-empty, then can mark the project completed and export it.

The pass score counts as approval. `_parse_review_report` sets `approved` when `quality_score` is at least `settings.scholar_forge_review_pass_score` (75 in `bk/src/config.py` unless the environment overrides it).

## Run

From the repo root, with the backend virtualenv:

```bash
bk/.venv/bin/python .cursor/skills/verify-scholarforge-generation/check.py
```

Python 3.12.4. No extra packages. No network. About two seconds.

Exit 0 means both properties hold. Exit 1 means at least one property failed on the code; the traces are the counterexample. Exit 2 means the check itself broke. Do not treat exit 1 as a broken script until you replay the trace and find a step the code cannot take.

## What the check does

`check.py` calls the real functions in `bk/src/scholar_forge_service.py`.

- `_run_paragraph_pipeline` runs for review caps 1 and 2. Each round is one of: rejected with score 0, approved with score 0, or rejected with score equal to the live pass score. The writer is a local stub that yields one sentence. Reviewer replies are local JSON. 3² + 3 sequences.
- `stream_generate_document` is called with seven plan shapes: no structure, structure with plan missing, plan text with no structure, empty plan, three spaces, a newline, and one non-blank plan. `_resolve_role` is replaced with a probe that records the call and raises, so a plan that should be refused never reaches web search, paragraphs, or PDF.

`bk/src/api.py` `generate_scholar_forge` is the only caller of `stream_generate_document`. It does not add a second guard. The check does not start HTTP.

## Coverage

| Code | What the check describes |
|---|---|
| `bk/src/scholar_forge_service.py` `_run_paragraph_pipeline` | write, review, revise, then the status assignment after the review loop |
| `bk/src/scholar_forge_service.py` `_parse_review_report` | score-at-pass-score becomes approval |
| `bk/src/scholar_forge_service.py` `stream_generate_document` | the guard before `_resolve_role` |
| `bk/src/api.py` `generate_scholar_forge` | calls the function above and adds no guard |

Sync commit: `c8d4430793ad82be4a68effe73274fca461c3199`

That commit is not a clean snapshot. On the day this skill was written, `bk/src/scholar_forge_service.py`, `bk/src/api.py`, and `bk/src/models.py` already differed from it. The check describes `scholar_forge_service.py` as it is on disk.

sha256 of `bk/src/scholar_forge_service.py` when this description was confirmed: `beb2b30c81c8247ee8a5a184b2e883bc347796a70ab59b2c13a5d5b514a8e354`

Move the sync commit forward only after you confirm that this file still describes the code at the new commit, then rerun the check. If the sha256 changes, or `git diff <sync commit> -- bk/src/scholar_forge_service.py bk/src/api.py` shows a change to these functions, re-read them before trusting a pass. A pass on a stale description is not a proof.

## How to read a failure

Replay the printed steps on the open file.

- A step that cannot happen is a modeling error. Fix `check.py`, say what was wrong, and rerun. Do not weaken the property.
- Every step can happen: it is a bug in the product code. Report it. Do not edit the product code unless the user asks. Do not change the property so the current code passes.

The check was shown to fail on purpose, then restored to the hash above:

- Deleting the guard in `stream_generate_document` made a project with no structure and no plan call the writer.
- Changing the assignment after the review loop from `approved` to `revising` made the ten sequences where the reviewer said yes fail, and the two all-reject sequences pass.

## Findings on the confirmed file

Both properties fail. These are bugs in the code, not a bad script.

**Rejected paragraphs are stored as approved.** Caps 1 and 2, every round rejected with score 0. Ten other sequences hold, including a real approval and a rejection whose score equals the pass score. After the loop, `_run_paragraph_pipeline` still sets `record.content` and `record.status = "approved"` (`scholar_forge_service.py` around line 1134). The earlier `record.status = "approved"` inside the loop (around line 1089) runs only when `report.approved` is true.

**A whitespace plan starts the writer.** Structure set, `final_plan` three spaces, and the same for a newline. Missing, empty, and absent plans do not call the writer. The guard is `if not project.structure or not project.final_plan` (around line 1149). A string of spaces is truthy, so the guard does not return, and `_resolve_role("writer")` runs. The probe raises before status becomes `generating`, so this run does not show a finished PDF.

## Left out

Caps above 2. Blank strings other than empty, three spaces, and a newline. A structure with no sections: the guard passes when the plan has text, the section loop writes nothing, and the function can still set `completed`. That path was read and not executed, because a successful `_resolve_role` continues into web search and PDF. Web search, polish, RAG, PDF, the HTTP route, and two generates at once are out of this check.

After a change that did not rerun this check, use `/maintain-formal-verification-skill`.
