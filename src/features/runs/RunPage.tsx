import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router";
import { runTreeQuery } from "../../api/queries";
import { QueryState } from "../../ui/QueryState";

export function RunPage() {
  const { runId = "" } = useParams();
  const tree = useQuery(runTreeQuery(useQueryClient(), runId));
  return <QueryState query={tree}>{(t) => <h1>{t.view.workflow}</h1>}</QueryState>;
}
