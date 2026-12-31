"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { api } from "@/api/client";
import { explain } from "@/api/explain";
import { countryName } from "@/profiles/countries";
import { NameOf, Person, useName } from "@/profiles/names";
import { useActing } from "@/social/engagement";
import { ButtonLink } from "@/ui/button";
import { Confirm } from "@/ui/confirm";
import { Load } from "@/ui/load";
import { Notice } from "@/ui/notice";
import { useTitle } from "@/ui/title";
import { closes } from "@/ui/when";
import { Received } from "./applications";
import { Apply } from "./apply";
import { type Opportunity, WORDS } from "./draft";

export function useOpportunity(id: string) {
  return useQuery({
    queryKey: ["opportunity", id],
    queryFn: ({ signal }) =>
      api("get", "/v1/opportunities/{opportunity_id}", {
        path: { opportunity_id: id },
        signal,
      }),
  });
}

export function OpportunityPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <Load query={useOpportunity(id)} what="this">
      {(data) => <Shown key={id} opportunity={data} />}
    </Load>
  );
}

function Shown({ opportunity }: { opportunity: Opportunity }) {
  const { acting } = useActing();
  const author = useName(opportunity.author_profile_id);
  const queries = useQueryClient();
  const isMine = acting === opportunity.author_profile_id;
  const isOpen = opportunity.state === "open";
  useTitle(opportunity.title);
  const closing = useMutation({
    mutationFn: async () => {
      const now = await api(
        "post",
        "/v1/opportunities/{opportunity_id}/close",
        {
          path: { opportunity_id: opportunity.id },
          acting: opportunity.author_profile_id,
        },
      );
      queries.setQueryData(["opportunity", opportunity.id], now);
      await queries.invalidateQueries({ queryKey: ["opportunities"] });
    },
  });
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8">
      <div>
        <p className="mb-2 font-medium">
          {opportunity.type === "audition" ? "Audition" : "Jam"} ·{" "}
          <span className={isOpen ? "text-red-dark" : ""}>
            {isOpen ? closes(opportunity.closes_at) : "Closed"}
          </span>
        </p>
        <h1 className="text-4xl sm:text-6xl">{opportunity.title}</h1>
      </div>
      {author && (
        <Person profile={author}>
          {author.city}, {countryName(author.country)}
        </Person>
      )}
      {opportunity.description && (
        <p className="whitespace-pre-line">{opportunity.description}</p>
      )}
      {opportunity.jampad_id && (
        <p>
          Suggested place: <NameOf id={opportunity.jampad_id} />
        </p>
      )}
      {isMine && isOpen && (
        <div className="flex flex-wrap items-start gap-4 border-ink border-y-2 py-4">
          <ButtonLink
            href={`${WORDS[opportunity.type].path}/${opportunity.id}/edit`}
          >
            Edit
          </ButtonLink>
          <Confirm
            label="Close it"
            question="Close this for good? Nobody can answer any more. You can still decide about those who did."
            yes="Yes, close it"
            busy={closing.isPending}
            onYes={() => closing.mutate()}
          />
          {closing.isError && <Notice>{explain(closing.error)}</Notice>}
        </div>
      )}
      {isMine && (
        <Received
          opportunity={opportunity.id}
          acting={opportunity.author_profile_id}
        />
      )}
      {!isMine && isOpen && <Apply opportunity={opportunity} />}
    </div>
  );
}
