# Design

## Context

See proposal.md for why. Today `SkoolAiChat` sets `loading`, disables the textarea, and ignores `handleSend` until the request ends. Cancel aborts `abortControllerRef` and clears `loading`. A cancelled axios or stream error is already ignored, so it does not become an error bubble. One file may be attached.

## Goals / Non-Goals

**Goals:**

- One waiting cover over the existing composer, with the same draft field.
- One held draft, not a list.
- Interrupt resends through the existing `sendMessage` path.

**Non-Goals:**

- A queue of several messages.
- Editing a reply that has already finished.
- Replaying the file from the aborted turn.
- A new chat API or a second composer component.
- Changing ScholarForge or the PDF reader.

## Decisions

1. **Cover the send row, keep one field.** The waiting layer sits on the composer and replaces the send button with Cancel, Queue, and Interrupt and insert. The existing textarea stays the draft. A second input would split focus and the phone keyboard rules.
   - Alternative: a modal over the whole chat. Rejected. It hides the reply that is still streaming.

2. **One slot.** Queue stores `{ text, file }`. Queue again overwrites that slot and shows the held text on the cover. When `loading` goes false because the request finished, and the finish was not a cancel or an interrupt, `sendMessage` runs with the slot and the slot clears.
   - Alternative: a list of queued prompts. Rejected. The request is one next message, and a list needs reorder and delete that nobody asked for.

3. **Cancel does not flush the slot.** Abort, leave the draft in the field, and if a slot was held, put it back into the field and clear the slot. The operator did not ask for that draft to send.
   - Alternative: cancel means "stop, then send the queue." Rejected. That merges Cancel and Queue.

4. **Interrupt builds one prompt and sends it.** Abort with a reason the `catch` already treats as cancel, so no error bubble. The text is the previous user prompt, a blank line, then the draft. Drop the in-flight user bubble's pending assistant placeholder if one was added. Call `sendMessage` with the joined text and the draft's file only.
   - Alternative: edit the stored server message in place. Rejected. The chat API has no edit-the-last-turn call, and a new send is what "send" means.

5. **Empty draft.** Queue and Interrupt and insert are disabled until the field has text or a file. Cancel stays enabled for the whole wait.

6. **Accessibility.** From the accessibility review: names match the labels, the cover is a status (not color alone), focus stays in the draft when the cover opens, Escape runs Cancel and does not clear the draft or fall through to another Escape handler, hit targets are at least 24px and 44px on a phone, contrast matches the chat surfaces, and any motion is dropped under `prefers-reduced-motion`.

## Risks / Trade-offs

- [Abort arrives after the reply was already saved] → The next send is still a new turn. The stopped reply may remain in history if the server stored it before the abort. The client does not add an error bubble.
- [Interrupt joins a prompt that included a file name] → The joined text includes the visible user text only. The old file bytes are gone from the client.
- [Queue fires into a failed reply] → The held draft still sends. The operator asked for "after the last one responded," and an error response counts as finished. Cancel is how they stop that.

## Migration Plan

Frontend only. Reload Dorph AI. Rollback is reverting the composer change. No data migration.

## Open Questions

None. The three actions and the one-slot queue are specified.
