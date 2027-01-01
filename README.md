# Frikkinwave, the website

A social platform for musicians. This is its website, made with Next.js. The services behind
it are in [frikkinwave-backend](https://github.com/uditaditya-tech/frikkinwave-backend), with
the plan and the decisions.

```
browser ----> this site (Vercel): pages, scripts and fonts, the same for everybody
   |
   +--------> the API: everything about people, with the cookies of the session
   |            and two open connections: alerts always, chat while reading messages
   |
   +--------> Cloudflare R2: pictures and PDFs
   |
   +--------> YouTube: only after somebody presses play
```

The site has no server code of its own and holds no secrets.

## Start it

You need Node 24 or newer and the backend next to this folder.

1. In `frikkinwave-backend`: `make up`, and `make demo` for made-up people.
2. Here: `npm install`, then `npm run dev`, then open http://localhost:3000.

Signing in needs `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in the backend's `.env`. Tests
do not: they use accounts made by a command of the backend.

## Commands

|                     |                                                                                  |
| ------------------- | -------------------------------------------------------------------------------- |
| `npm run dev`       | the site, changing while you type                                                |
| `npm run lint`      | style and types                                                                  |
| `npm run format`    | format and apply safe fixes                                                      |
| `npm test`          | journeys in a real browser against the real services, at computer and phone size |
| `npm run contracts` | make the types in `src/api/schema` again                                         |

`npm test` uses a site that already runs on port 3000, or builds one. The backend can be
somewhere else: `BACKEND_DIR=/path npm test`.

## Two repositories

`backend.json` names one commit of the backend. The types come from the API description there,
and the checks start the backend at that commit. To use something new in the API: merge and
release the backend first, put its commit in `backend.json`, and run `npm run contracts`. What
no longer fits is then a type error.

## Where things are

- `src/app`: one folder for each address
- `src/api`: asking the API, and keeping the session alive
- `src/shell`: the frame around pages, who is signed in, and as which profile they act,
  and what everybody sees while the servers are off (`curtain.tsx`)
- `src/profiles`: public pages, the form for creating and editing, pictures and videos
- `src/social`: posts, comments, likes and follows
- `src/feed`, `src/search`, `src/concerts`, `src/opportunities` (auditions and jams)
- `src/alerts`: the list, and the stream that says when something is new
- `src/chat`: messages, and the connection they arrive through
- `src/requests`: band invites, jam invites and blocking
- `src/moderation`: reporting, and the page where moderators decide
- `src/ui`: buttons, fields and other pieces. Colours and fonts are in `src/app/globals.css`

Moderators decide at `/moderation`. No link leads there, and everybody else gets "not found".
Who is one is a setting of the backend, `MODERATOR_USER_IDS`.

A profile is at `/@handle`, which `next.config.ts` turns into `src/app/profile/[handle]`.
