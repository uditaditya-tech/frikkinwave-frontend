# Frikkinwave website

@AGENTS.md

The plan, the status and the decisions are in the backend repository, next to this one:
`docs/STATUS.md`, `docs/PLAN.md` and decisions 0034 to 0036. Read `STATUS.md` first.

## Rules

- Build each part once, in its final form. Add no package that is not in decision 0035.
- No secrets, and no server code that touches people's data. The browser asks the API itself.
- Every call goes through `api()` in `src/api/client.ts`. Branch on `code`, never on text.
- Never edit `src/api/schema`. Change `backend.json` and run `npm run contracts`.
- Text from users and news is untrusted: no `dangerouslySetInnerHTML`, and links only to `https:`.
- What people search for stays after the `#` in the address, where no server sees it.
- Searches cost money: ask when somebody presses a button, not for every letter.
- Likes and followers are counted a moment later. After a change, adjust the number shown and do not ask again.
- Colours and fonts only from `src/app/globals.css`. Loud type is for names and titles.
- Everything works with a keyboard and on a phone. Errors are said in words, at their field.
- Next.js keeps a page alive, hidden, after people leave it. Decide what it should forget.
- Tests are journeys against the real services. Only what cannot be caused there is pretended.
- `npm run lint` and `npm test` before a pull request.
- Udit is the only contributor: no co-author lines or generated-by notes.
