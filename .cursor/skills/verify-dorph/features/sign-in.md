# Sign in

Sign in lets a person open Dorph AI with the local admin username and password, and it rejects a wrong password without leaving the login form.

## Sub-features

- `sign-in-open` shows the Dorph AI login form.
- `sign-in-ok` accepts the bootstrap admin and lands in chat.
- `sign-in-bad-password` stays on the form and shows an error.

## How to get to it (user POV)

- Open `/login`.
- Open any signed-out page. DorphNotes and chat send the browser to `/login`.

## Driving it with verify-dorph

Preconditions:

- `verify-dorph.sh doctor` prints `verify-dorph: ok`.
- The browser origin is `http://127.0.0.1:13031`.

- **Open the form.** Go to `http://127.0.0.1:13031/login`. The heading reads `Dorph AI`, with textboxes named `Username or email` and `Password`, and a button named `Sign in`.
- **Reject a bad password.** Fill `Username or email` with the username doctor printed and `Password` with `not-the-password`, then click `Sign in`. An alert is visible and the path stays `/login`. The composer placeholder is absent.
- **Sign in.** Fill `Username or email` with that same username, and `Password` with the password that doctor accepted (`ADMIN_PASSWORD`, else `BOOTSTRAP_ADMIN_PASSWORD`, from the environment or the repo-root `.env`, otherwise `admin123`). Click `Sign in`. The path is `/` and the composer placeholder is `Type a message or upload image/PDF…`.
- **Proof.** Save a snapshot and a screenshot of the signed-in chat to `artifacts/sign-in/chat.aria.txt` and `artifacts/sign-in/chat.png`. Both show Dorph AI and the composer placeholder. Do not write the password into either file.

## Gotchas

- `localhost:13031` does not share the `127.0.0.1` cookie. Use the URL doctor printed.
- The button label is `Signing in…` while the request is in flight. Wait until the path changes or an alert appears.
- A wrong password surfaces as an alert whose text is the API error (`Invalid username/email or password`), not a navigation.
- Doctor already proved the password. The browser step must type that same password. A doctor pass is not a substitute for the form.
- The published local username is `dorphadmin`. This checkout's repo-root `.env` can set `ADMIN_USERNAME` to something else. Use the username on the `login ok user=` line, not a remembered default.
