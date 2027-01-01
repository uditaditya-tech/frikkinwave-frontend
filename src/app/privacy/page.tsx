import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "What Frikkinwave stores about you, who sees it, and how it goes.",
};

const CONTACT = "privacy@frikkinwave.com";

/** Every sentence is a promise. Change it together with the services it is about. */
export default function Page() {
  return (
    <article className="flex max-w-2xl flex-col gap-10">
      <header className="flex flex-col gap-4">
        <h1 className="text-5xl">Privacy</h1>
        <p>
          Frikkinwave is a learning project, run by one person. It has no
          advertising, sells nothing about you, and does not follow you to other
          sites. Since 1 January 2027.
        </p>
      </header>

      <Part title="What we store">
        <li>
          <b>From Google, when you sign in:</b> your email address and the
          number of your Google account. We show them to nobody and never see
          your password.
        </li>
        <li>
          <b>What you enter:</b> profiles, posts, pictures, comments, likes,
          follows, concerts, auditions, applications with their PDFs, and
          messages.
        </li>
        <li>
          <b>Four cookies,</b> all needed for signing in and staying signed in.
          They end after 30 days at the latest.
        </li>
      </Part>

      <Part title="Who can see it">
        <li>
          <b>Everybody:</b> your profiles, posts, comments and announcements,
          even without an account.
        </li>
        <li>
          <b>Only those involved:</b> messages, requests and applications. They
          are not encrypted from end to end, so whoever runs the servers could
          technically read them.
        </li>
        <li>
          <b>The address of a rehearsal room</b> stays hidden unless its owner
          makes it public.
        </li>
      </Part>

      <Part title="Who works for us">
        <li>
          <b>Google Cloud</b> runs our servers and databases in the US and, at
          times, in India. Its Vision service checks each picture before it is
          shown.
        </li>
        <li>
          <b>OpenAI</b> gets the public text of profiles, posts and
          announcements, and what you type into the search, so that search
          understands the meaning. It never gets your messages, applications or
          email address.
        </li>
        <li>
          <b>Cloudflare</b> stores pictures and PDFs. <b>Vercel</b> delivers
          this website. <b>Grafana</b> keeps technical records, without your
          texts.
        </li>
        <li>
          <b>YouTube</b> learns of you only when you press play on a video.
        </li>
        <li>
          Like every website, these companies see your internet address when
          your browser asks them for something. Our own services do not write it
          down.
        </li>
      </Part>

      <Part title="How it goes away">
        <li>
          Delete your account under “Your profiles”. Your profiles disappear at
          once, and everything about you is erased after 30 days. Our servers
          are not always on, so it can happen a little later: the next time they
          run.
        </li>
        <li>
          Three things stay longer: copies in our backups, until we delete those
          backups; decisions about reported content; and past concerts, because
          they also belong to the bands that played.
        </li>
      </Part>

      <Part title="Ask us">
        <li>
          To see, correct or erase what we have about you, or to complain, write
          to{" "}
          <a
            href={`mailto:${CONTACT}`}
            className="underline underline-offset-4 hover:decoration-2"
          >
            {CONTACT}
          </a>
          .
        </li>
      </Part>
    </article>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-ink border-t-2 pt-4">
      <h2 className="mb-3 text-2xl">{title}</h2>
      <ul className="flex flex-col gap-3">{children}</ul>
    </section>
  );
}
