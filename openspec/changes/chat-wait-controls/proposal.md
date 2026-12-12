# Proposal

## Why

While Dorph AI is answering, the composer stays a disabled input with an hourglass. The operator cannot type the next prompt, line it up, or fold it into the question that is still running. The only control is abort.

## What Changes

- While a reply is in flight, a waiting layer covers the composer and says the assistant is still responding.
- The same text field stays usable for the next draft. Send is replaced by three actions:
  - **Cancel** aborts the in-flight reply and does not send anything else. A draft already typed stays in the field.
  - **Queue** holds that draft. It is sent once, after the in-flight reply finishes. A second Queue replaces the held draft. Only one draft is held.
  - **Interrupt and insert** aborts the in-flight reply, joins the new draft onto the user prompt that was being answered, and sends that combined prompt immediately.
- Cancel does not release a queued draft. Interrupt does not wait for the aborted reply.
- Phone layout keeps these actions visible above the keyboard and at the existing tap size.

## Capabilities

### New Capabilities

- `chat-composer-wait`: Waiting cover on the Dorph AI composer, and the cancel, queue, and interrupt-and-insert actions.

### Modified Capabilities

- `dorph-phone-chat`: The waiting cover is part of the composer, so the phone rules for visibility and tap size apply to Cancel, Queue, and Interrupt and insert.

## Impact

- `dorph/frontend/src/SkoolAiChat.js` and its composer styles. `sendMessage` currently returns immediately when `loading` is true, and cancel only aborts the `AbortController`.
- English and Chinese strings in `dorph/frontend/src/lib/messages.js`.
- No new API. Interrupt resends through the existing chat request. The aborted request must not be shown as an error.
- One attached file at a time, same as today. Queue and interrupt carry the draft's file. They do not replay the file from the aborted turn.
