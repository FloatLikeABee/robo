# Tasks

## 1. Wait decisions

- [x] 1.1 Add a pure helper for the held draft and the interrupt join: one slot, a second queue replaces it, cancel returns the slot to the field and does not send, interrupt joins the previous user text, a blank line, and the draft. Verify with a node test that those four cases pass and that an empty draft cannot queue or interrupt.
- [x] 1.2 Add English and Chinese labels for the waiting status, Cancel, Queue, and Interrupt and insert in `messages.js`. Verify both locales contain all four strings.

## 2. Composer

- [x] 2.1 In `SkoolAiChat.js`, show the waiting cover while `loading` is true, keep the draft field editable, and replace send with the three actions. Queue and Interrupt and insert stay disabled when the draft is empty. Verify the helper test from 1.1 still passes and a render or source test shows the three action names on the cover.
- [x] 2.2 Wire Cancel to abort without an error bubble and without sending the held draft. Wire Queue to send the held draft only after the in-flight request finishes on its own. Wire Interrupt and insert to abort and call the existing send path with the joined text and the draft file only. Verify the cancel path does not append an error message, and the interrupt path sends the joined text.
- [x] 2.3 Keep focus in the draft when the cover appears, return focus there when it closes, and make Escape run Cancel without clearing the draft or reaching another Escape handler. Announce the waiting state as a status. Verify with a component test or a documented keyboard check that Escape does not empty the field.

## 3. Phone

- [x] 3.1 Style the cover so it stays in the composer, does not scroll the page sideways, drops motion under `prefers-reduced-motion`, and gives each action a 44px hit area inside the phone media block. Verify `phoneChat.test.js` asserts the 44px targets and no horizontal overflow for the cover.
