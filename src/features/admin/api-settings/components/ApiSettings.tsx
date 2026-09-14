"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, Copy, Check, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import ApiDocumentation from "./ApiDocumentation";

type SavedSecret = {
  _id: string;
  preview?: string;
  createdAt?: string;
  secret?: string;
  canReveal?: boolean;
  visible?: boolean;
};

export default function ApiSettings() {
  const [secrets, setSecrets] = useState<SavedSecret[]>([]);
  const [generating, setGenerating] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);

  async function loadSecrets(signal?: AbortSignal) {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/settings/api-secrets", {
        cache: "no-store",
        signal,
      });
      const result = await response.json();
      if (!response.ok || !result.success)
        throw new Error(result.error?.message || "Unable to load API secrets");
      if (signal?.aborted) return;
      setSecrets(result.data.secrets);
      setCopied(null);
    } catch (error) {
      if (signal?.aborted) return;
      setError(
        error instanceof Error ? error.message : "Unable to load API secrets",
      );
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    void loadSecrets(controller.signal);
    return () => controller.abort();
  }, []);

  async function remove(record: SavedSecret) {
    if (
      !window.confirm(
        `Delete API secret ${record.preview || (record.createdAt ? `created ${new Date(record.createdAt).toLocaleString()}` : "with unavailable preview")}? Systems using it will immediately lose access.`,
      )
    )
      return;
    setPending(true);
    setError("");
    try {
      const response = await fetch(
        `/api/admin/settings/api-secrets/${record._id}`,
        { method: "DELETE" },
      );
      const result = await response.json();
      if (!response.ok || !result.success)
        throw new Error(result.error?.message || "Unable to delete API secret");
      setSecrets((previous) =>
        previous.filter((secret) => secret._id !== record._id),
      );
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to delete API secret",
      );
    } finally {
      setPending(false);
    }
  }

  async function generate() {
    setGenerating(true);
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/admin/settings/api-secrets", {
        method: "POST",
      });
      const result = await response.json();
      if (!response.ok || !result.success)
        throw new Error(
          result.error?.message || "Unable to generate API secret",
        );
      setSecrets((previous) => [
        { ...result.data, visible: true },
        ...previous,
      ]);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to generate API secret",
      );
    } finally {
      setGenerating(false);
      setPending(false);
    }
  }

  async function getFullSecret(record: SavedSecret): Promise<string> {
    if (record.secret) return record.secret;
    const response = await fetch(
      `/api/admin/settings/api-secrets/${record._id}`,
      { cache: "no-store" },
    );
    const result = await response.json();
    if (!response.ok || !result.success)
      throw new Error(result.error?.message || "Unable to retrieve API secret");
    setSecrets((previous) =>
      previous.map((item) =>
        item._id === record._id
          ? { ...item, secret: result.data.secret }
          : item,
      ),
    );
    return result.data.secret;
  }

  async function reveal(record: SavedSecret) {
    if (record.visible) {
      setSecrets((previous) =>
        previous.map((item) =>
          item._id === record._id ? { ...item, visible: false } : item,
        ),
      );
      return;
    }
    setPending(true);
    setError("");
    try {
      await getFullSecret(record);
      setSecrets((previous) =>
        previous.map((item) =>
          item._id === record._id ? { ...item, visible: true } : item,
        ),
      );
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to reveal API secret",
      );
    } finally {
      setPending(false);
    }
  }

  async function copy(record: SavedSecret) {
    setPending(true);
    setError("");
    try {
      const secret = await getFullSecret(record);
      await navigator.clipboard.writeText(secret);
      setCopied(record._id);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to copy API secret",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">API</h1>
        <p className="text-muted-foreground">
          Connect external systems to customer history and agent performance.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>API secrets</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p>
            New secrets are shown in full. Saved secrets are masked; use the eye
            to reveal or the copy icon to copy the full key. Deleting a secret
            revokes its API access.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={generate} disabled={pending || loading}>
              {generating ? "Generating…" : "Generate API secret"}
            </Button>
            <Button
              variant="outline"
              onClick={() => loadSecrets()}
              disabled={pending || loading}
            >
              Refresh list
            </Button>
          </div>
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          <div aria-live="polite" className="space-y-3">
            {loading && <p>Loading saved API secrets…</p>}
            {!loading && !error && secrets.length === 0 && (
              <p>No API secrets generated yet.</p>
            )}
            {secrets.map((record) => (
              <div
                key={record._id}
                className="flex flex-wrap items-center gap-3 rounded border p-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <code className="break-all select-all">
                    {record.visible && record.secret
                      ? record.secret
                      : record.preview ||
                        "Older key · last four characters not saved"}
                  </code>
                  <p className="text-xs text-muted-foreground">
                    {record.createdAt
                      ? `Created ${new Date(record.createdAt).toLocaleString()}`
                      : ""}
                  </p>
                  {!record.canReveal && !record.secret && (
                    <p className="text-xs text-muted-foreground">
                      This older key was stored before reveal was available.
                      Generate a new key to use reveal and copy.
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    title={record.visible ? "Hide secret" : "Reveal secret"}
                    aria-label={
                      record.visible ? "Hide secret" : "Reveal secret"
                    }
                    disabled={
                      pending ||
                      loading ||
                      (!record.canReveal && !record.secret)
                    }
                    onClick={() => reveal(record)}
                  >
                    {record.visible ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    title={copied === record._id ? "Copied" : "Copy secret"}
                    aria-label={
                      copied === record._id ? "Copied" : "Copy secret"
                    }
                    disabled={
                      pending ||
                      loading ||
                      (!record.canReveal && !record.secret)
                    }
                    onClick={() => copy(record)}
                  >
                    {copied === record._id ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    variant="destructive"
                    size="icon"
                    title="Delete secret"
                    aria-label="Delete secret"
                    disabled={pending || loading}
                    onClick={() => remove(record)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      <ApiDocumentation />
    </div>
  );
}
