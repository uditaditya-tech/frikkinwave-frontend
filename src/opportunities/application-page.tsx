"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api } from "@/api/client";
import { explain } from "@/api/explain";
import { countryName } from "@/profiles/countries";
import { Person, useName } from "@/profiles/names";
import { Video } from "@/profiles/videos";
import type { Mine } from "@/shell/me";
import { ActingAs } from "@/shell/signed-in";
import { Button, ButtonLink } from "@/ui/button";
import { Confirm } from "@/ui/confirm";
import { Load } from "@/ui/load";
import { Notice } from "@/ui/notice";
import { Outside } from "@/ui/outside";
import { ago } from "@/ui/when";
import { type Application, STATES } from "./applications";
import { type Opportunity, WORDS } from "./draft";
import { useOpportunity } from "./opportunity-page";

export function ApplicationPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <ActingAs>
      {(acting) => (
        <Opened key={`${acting.id} ${id}`} acting={acting} id={id} />
      )}
    </ActingAs>
  );
}

function Opened({ acting, id }: { acting: Mine; id: string }) {
  const application = useQuery({
    queryKey: ["application", acting.id, id],
    queryFn: ({ signal }) =>
      api("get", "/v1/applications/{application_id}", {
        path: { application_id: id },
        acting: acting.id,
        signal,
      }),
  });
  return (
    <Load query={application} what="the application">
      {(data) => <With acting={acting} application={data} />}
    </Load>
  );
}

function With({
  acting,
  application,
}: {
  acting: Mine;
  application: Application;
}) {
  return (
    <Load
      query={useOpportunity(application.opportunity_id)}
      what="the application"
    >
      {(data) => (
        <Shown acting={acting} application={application} opportunity={data} />
      )}
    </Load>
  );
}

function Shown({
  acting,
  application,
  opportunity,
}: {
  acting: Mine;
  application: Application;
  opportunity: Opportunity;
}) {
  const isAuthor = opportunity.author_profile_id === acting.id;
  const isJam = opportunity.type === "jam";
  const other = useName(
    isAuthor ? application.applicant_profile_id : opportunity.author_profile_id,
  );
  const isChosenForJam = application.status === "selected" && isJam;
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8">
      <div>
        <p className="mb-2 font-medium">
          {isAuthor ? "An answer to" : "Your answer to"}
        </p>
        <h1 className="text-4xl sm:text-5xl">
          <Link
            href={`${WORDS[opportunity.type].path}/${opportunity.id}`}
            className="underline-offset-4 hover:underline"
          >
            {opportunity.title}
          </Link>
        </h1>
      </div>
      {other && (
        <Person profile={other}>
          {other.city}, {countryName(other.country)} ·{" "}
          {ago(application.created_at)}
        </Person>
      )}
      <p className="font-medium" role="status">
        {STATES[application.status]}
        {application.status === "selected" && !isJam && (
          <span className="font-normal">
            {isAuthor
              ? ". The invite to your band is on its way to them."
              : ". You get their invite as an alert."}
          </span>
        )}
      </p>
      {application.message ? (
        <p className="whitespace-pre-line">{application.message}</p>
      ) : (
        <p className="text-soft">Without a message.</p>
      )}
      {application.attachments.length > 0 && (
        <ul aria-label="Attached" className="flex flex-col gap-4">
          {application.attachments.map((one) => (
            <li key={one.id}>
              {one.kind === "youtube" && one.youtube_video_id ? (
                <Video
                  video={{
                    youtube_video_id: one.youtube_video_id,
                    title: "Video",
                  }}
                />
              ) : one.kind === "link" && one.url ? (
                <Outside href={one.url}>{one.url}</Outside>
              ) : one.kind === "pdf" ? (
                <Pdf
                  acting={acting.id}
                  id={one.id}
                  name={one.file_name ?? "PDF"}
                />
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {other && (isAuthor || isChosenForJam) && (
        <div>
          <ButtonLink href={`/messages/to/${other.handle}`}>
            Write to {other.display_name}
          </ButtonLink>
        </div>
      )}
      <Decide
        acting={acting.id}
        application={application}
        isAuthor={isAuthor}
        isJam={isJam}
      />
    </div>
  );
}

/** The link works for five minutes, so it is asked for when somebody wants the file. */
function Pdf({
  acting,
  id,
  name,
}: {
  acting: string;
  id: string;
  name: string;
}) {
  const loading = useMutation({
    mutationFn: () =>
      api("get", "/v1/attachments/{attachment_id}/download", {
        path: { attachment_id: id },
        acting,
      }),
    onSuccess: ({ url }) => {
      if (url.startsWith("https://")) window.location.assign(url); // saves it, stays here
    },
  });
  return (
    <div className="flex flex-col items-start gap-2">
      <Button busy={loading.isPending} onClick={() => loading.mutate()}>
        Download {name}
      </Button>
      {loading.isError && <Notice>{explain(loading.error)}</Notice>}
    </div>
  );
}

type Decision = "shortlist" | "select" | "reject" | "withdraw";

function Decide({
  acting,
  application,
  isAuthor,
  isJam,
}: {
  acting: string;
  application: Application;
  isAuthor: boolean;
  isJam: boolean;
}) {
  const queries = useQueryClient();
  const { id, status } = application;
  const deciding = useMutation({
    mutationFn: (decision: Decision) =>
      api("post", "/v1/applications/{application_id}/{decision}", {
        path: { application_id: id, decision },
        acting,
      }),
    onSuccess: (now) => {
      queries.setQueryData(["application", acting, id], now);
      queries.invalidateQueries({ queryKey: ["applications", acting] });
      queries.invalidateQueries({
        queryKey: ["received", application.opportunity_id],
      });
    },
  });
  if (status !== "applied" && status !== "shortlisted") return null;
  const busy = deciding.isPending;
  const press = (decision: Decision) => () => deciding.mutate(decision);
  return (
    <div className="flex flex-col gap-4 border-ink border-t-2 pt-6">
      {isAuthor ? (
        <>
          <div className="flex flex-wrap gap-3">
            <Button kind="loud" busy={busy} onClick={press("select")}>
              {isJam ? "Say yes" : "Choose them"}
            </Button>
            {status === "applied" && (
              <Button busy={busy} onClick={press("shortlist")}>
                Shortlist
              </Button>
            )}
            <Button kind="quiet" busy={busy} onClick={press("reject")}>
              Decline
            </Button>
          </div>
          <p className="text-soft text-sm">
            {isJam
              ? "They hear about a yes. They are not told about a no."
              : "If you choose them, they get an invite to the band. They are told about a no, but not about the shortlist."}
          </p>
        </>
      ) : (
        <div>
          <Confirm
            label="Take it back"
            question="Take it back? You can’t answer this one again, and your PDFs are deleted."
            yes="Yes, take it back"
            busy={busy}
            onYes={press("withdraw")}
          />
        </div>
      )}
      {deciding.isError && (
        <Notice>
          {explain(deciding.error, {
            already_decided:
              "This was decided meanwhile. Load the page again to see it.",
          })}
        </Notice>
      )}
    </div>
  );
}
