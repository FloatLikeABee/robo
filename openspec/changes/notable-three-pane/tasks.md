# Tasks

## 1. Layout

- [x] 1.1 Replace the stub editor with a sidebar (All Notes, Notebooks, Tags, each with a count), a search field, and a title list. Verify a page load of `http://127.0.0.1:7021/` contains those three labels and the search field.
- [x] 1.2 Render the selected note in the main pane, with an edit control that shows the markdown source and a save that writes `./data/notable`. Verify `scripts/test_notable_serve.py` saves source and the served page includes a rendered title from that file.

## 2. First open

- [x] 2.1 When `./data/notable` has no notes, copy `notable/resources/tutorial/notes/` in and select Welcome to Notable. Verify a test uses an empty directory and then finds `Welcome to Notable.md` there and in the note list.

## 3. Theme

- [x] 3.1 Keep the surface on `#11151B`, `#65D6C4`, and `#83B9FF`. Verify the served page still contains those three colors.

## Workflow follow-up

- Archive after review with `/opsx:archive`.
