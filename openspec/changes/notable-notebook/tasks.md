# Tasks

## 1. Pin

- [x] 1.1 Add `notable/` as a submodule at tag `v1.5.1`. Verify `git -C notable rev-parse HEAD` equals `git -C notable rev-parse v1.5.1` and `notable/LICENSE` contains `GNU AFFERO GENERAL PUBLIC LICENSE`.
- [x] 1.2 Keep the Dorph Go module free of that tree. Verify `dorph/go.mod` does not name `notable`.

## 2. Notebook server

- [x] 2.1 Serve the v1.5.1 renderer on `127.0.0.1:7021` and read and write notes only under `./data/notable`. Verify a test writes a markdown note through that server and reads the same bytes back from `./data/notable`.
- [x] 2.2 Load a Graphite Aurora override after the upstream stylesheet: background `#11151B`, accent `#65D6C4`, highlight `#83B9FF`, document title `Notable`. Verify the served HTML or CSS contains those three colors and the title.

## 3. Modal

- [x] 3.1 Open Notable from the Dorph AI header in the full shell modal. The frame uses the page host when that host is localhost, 127.0.0.1, or ::1, and the URL has no `userspanel_token`. Closing returns to the same chat. When 7021 is down, the modal shows a dark failure naming `./start-all.sh start notable`. Verify `dorph/frontend/src/appShellModal.test.js` covers the host swap, the missing token, and the failure string.

## 4. Launcher

- [x] 4.1 Add `notable` to `start-all.sh` on port 7021, without making the rest of `all` fail when Notable is absent. Verify `scripts/test-start-all-process-group.sh` sees `notable` in the service list and the help text.

## Workflow follow-up

- Archive the change after review with `/opsx:archive`.
