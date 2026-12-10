"use client";

import { useState } from "react";
import { siteUrl } from "@/config/site";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  apiEndpoints,
  errorExample,
  httpStatuses,
  paginationFields,
  type ApiField,
} from "../data/apiDocumentation";

function CodeExample({ title, code }: { title: string; code: string }) {
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setStatus("Copied");
    } catch {
      setStatus("Select the code to copy it");
    }
  }
  return (
    <div className="min-w-0 overflow-hidden rounded-lg border bg-slate-950 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 px-4 py-2">
        <span className="text-xs font-medium text-slate-300">{title}</span>
        <button
          type="button"
          onClick={copy}
          className="rounded px-2 py-1 text-xs text-slate-200 hover:bg-slate-800 focus-visible:outline focus-visible:outline-2"
          aria-label={`Copy ${title}`}
        >
          Copy
        </button>
      </div>
      {status && (
        <p role="status" className="px-4 pt-2 text-xs text-slate-300">
          {status}
        </p>
      )}
      <pre className="max-h-[440px] overflow-auto p-4 text-xs leading-6">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function FieldTable({
  rows,
  firstColumn = "Field",
}: {
  rows: ApiField[];
  firstColumn?: string;
}) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full min-w-[540px] text-left text-sm">
        <thead className="bg-muted/50">
          <tr>
            <th className="p-3 font-medium">{firstColumn}</th>
            <th className="p-3 font-medium">Type</th>
            <th className="p-3 font-medium">Description</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, type, description]) => (
            <tr key={name} className="border-t align-top">
              <td className="p-3 font-mono text-xs break-words">{name}</td>
              <td className="p-3 whitespace-nowrap text-xs text-muted-foreground">
                {type}
              </td>
              <td className="p-3 text-muted-foreground">{description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ApiDocumentation() {
  const [selected, setSelected] = useState("customers");
  const endpoint = apiEndpoints.find((item) => item.id === selected)!;
  return (
    <Card className="min-w-0 overflow-hidden">
      <CardHeader className="border-b">
        <div className="flex flex-wrap items-center gap-3">
          <CardTitle>API documentation</CardTitle>
          <span className="rounded border px-2 py-0.5 text-xs">v1</span>
        </div>
        <p className="text-sm text-muted-foreground">
          REST API · JSON responses · Bearer authentication
        </p>
      </CardHeader>
      <CardContent className="space-y-8 pt-6">
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">
            Authentication &amp; base URL
          </h2>
          <p className="text-sm text-muted-foreground">
            Generate a secret above and pass it with every request. No
            application login or session cookie is required.
          </p>
          <dl className="grid gap-3 rounded-lg border bg-muted/30 p-4 text-sm sm:grid-cols-[auto_1fr]">
            <dt className="font-medium">Production</dt>
            <dd className="break-all font-mono">{siteUrl()}</dd>
            <dt className="font-medium">Local development</dt>
            <dd className="font-mono">https://kafelamart.com</dd>
            <dt className="font-medium">Header</dt>
            <dd className="break-all font-mono">
              Authorization: Bearer &lt;API_SECRET&gt;
            </dd>
          </dl>
          <CodeExample
            title="Set your API secret · shell"
            code={"export HOLYGIFT_API_SECRET='YOUR_GENERATED_SECRET'"}
          />
          <p className="text-xs text-muted-foreground">
            Replace YOUR_GENERATED_SECRET with the full copied secret, not the
            masked preview. Examples use production; replace the origin with
            https://kafelamart.com for local requests. GET requests send filters
            in the URL and have no request body.
          </p>
        </section>
        <section className="space-y-5">
          <div className="flex flex-wrap gap-2" aria-label="Choose endpoint">
            {apiEndpoints.map((item) => (
              <Button
                key={item.id}
                variant={selected === item.id ? "default" : "outline"}
                aria-pressed={selected === item.id}
                onClick={() => setSelected(item.id)}
              >
                {item.title}
              </Button>
            ))}
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-800">
                GET
              </span>
              <h2 className="break-all font-mono text-sm font-semibold">
                {endpoint.path}
              </h2>
            </div>
            <p className="text-sm text-muted-foreground">
              {endpoint.description}
            </p>
          </div>
          <div key={endpoint.id} className="grid min-w-0 gap-4 xl:grid-cols-2">
            <CodeExample title="Request · cURL" code={endpoint.request} />
            <CodeExample
              title="200 OK · application/json"
              code={JSON.stringify(endpoint.response, null, 2)}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Response examples use fictional records. Optional fields depend on
            the saved data.
          </p>
          <details className="rounded-lg border p-4" open>
            <summary className="cursor-pointer font-semibold">
              Query parameters
            </summary>
            <div className="mt-4">
              <FieldTable rows={endpoint.parameters} firstColumn="Parameter" />
            </div>
          </details>
          <details className="rounded-lg border p-4">
            <summary className="cursor-pointer font-semibold">
              Response fields &amp; types
            </summary>
            <div className="mt-4 space-y-3">
              <FieldTable rows={endpoint.fields} />
              <p className="text-sm text-muted-foreground">{endpoint.notes}</p>
            </div>
          </details>
        </section>
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Pagination &amp; dates</h2>
          <p className="text-sm text-muted-foreground">
            Both endpoints accept page and limit. Search runs before pagination.
            Defaults are page=1 and limit=10; the maximum limit is 100. Read
            data.pagination.hasNext and increment page to retrieve more records.
          </p>
          <FieldTable rows={paginationFields} />
          <p className="text-sm text-muted-foreground">
            Use ISO date strings for date filters. End dates include the end of
            the day in the server timezone. Timestamps in JSON are ISO 8601
            strings; missing dates can be null or omitted.
          </p>
        </section>
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">
            Response format &amp; errors
          </h2>
          <p className="text-sm text-muted-foreground">
            Success responses contain success (boolean), data (object) and
            timestamp (date-time string). Errors contain success: false and
            error.message, error.code (number), and optional error.details.
            Responses are not cached.
          </p>
          <FieldTable rows={httpStatuses} firstColumn="HTTP status" />
          <CodeExample
            title="401 Unauthorized · application/json"
            code={JSON.stringify(errorExample, null, 2)}
          />
          <p className="text-sm text-muted-foreground">
            A deleted secret returns 401 on subsequent requests. Generate a new
            secret and update the calling system when an old secret is no longer
            available.
          </p>
        </section>
      </CardContent>
    </Card>
  );
}
