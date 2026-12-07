"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { EmptyState } from "@/components/ui/EmptyState";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { formatRelativeTime } from "@/lib/utils";
import type { Message } from "@/types/folio";
import { Check, Mail, MailOpen, Reply, Trash2 } from "lucide-react";

interface InboxManagerProps {
  initialMessages: Message[];
}

export function InboxManager({ initialMessages }: InboxManagerProps) {
  const router = useRouter();
  const confirm = useConfirm();
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [selectedId, setSelectedId] = useState<string | null>(
    initialMessages[0]?.id ?? null
  );

  const visible =
    filter === "unread" ? messages.filter((m) => !m.read) : messages;
  const selected =
    visible.find((m) => m.id === selectedId) ?? visible[0] ?? null;

  async function toggleRead(msg: Message, read: boolean) {
    setMessages((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, read } : m))
    );
    await fetch(`/api/messages/${msg.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ read }),
    });
    router.refresh();
  }

  async function handleSelect(msg: Message) {
    setSelectedId(msg.id);
    if (!msg.read) {
      await toggleRead(msg, true);
    }
  }

  async function handleDelete(msg: Message) {
    const ok = await confirm({
      title: "Delete inquiry?",
      description: `Permanently delete the message from ${msg.sender_name}? This cannot be undone.`,
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      tone: "danger",
    });
    if (!ok) return;
    setMessages((prev) => prev.filter((m) => m.id !== msg.id));
    await fetch(`/api/messages/${msg.id}`, { method: "DELETE" });
    router.refresh();
  }

  if (messages.length === 0) {
    return (
      <EmptyState
        title="No buyer messages yet"
        description="When a potential client fills out the contact form on your portfolio, their message appears right here and triggers an email alert."
      />
    );
  }

  const unreadCount = messages.filter((m) => !m.read).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          ariaLabel="Filter inbox messages"
          layout="wrap"
          size="sm"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All", badge: messages.length },
            { value: "unread", label: "Unread", badge: unreadCount },
          ]}
        />
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="All caught up!"
          description="You have zero unread inquiries."
          action={
            <Button variant="secondary" onClick={() => setFilter("all")}>
              Show all messages
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-12 items-start">
          {/* Message list */}
          <div className="space-y-2.5 lg:col-span-5">
            {visible.map((m) => {
              const active = selected?.id === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleSelect(m)}
                  className={`w-full text-left rounded-[16px] border-2 border-ink p-4 cursor-pointer transition-all ${
                    active
                      ? "bg-ink text-surface shadow-[4px_4px_0_#FF5A36]"
                      : "bg-surface text-ink hover:bg-surface-alt"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-heading text-sm font-extrabold truncate">
                      {!m.read && (
                        <span
                          aria-label="Unread"
                          className="h-2.5 w-2.5 shrink-0 rounded-full bg-accent border border-ink"
                        />
                      )}
                      {m.sender_name}
                    </span>
                    <span
                      className={`text-[11px] font-bold shrink-0 ${
                        active ? "text-surface/80" : "text-muted"
                      }`}
                    >
                      {formatRelativeTime(m.created_at)}
                    </span>
                  </div>
                  <p
                    className={`mt-1 text-xs truncate ${
                      active ? "text-surface/80" : "text-muted"
                    }`}
                  >
                    {m.sender_email}
                  </p>
                  <p
                    className={`mt-2 text-xs line-clamp-2 ${
                      active ? "text-surface/90" : "text-ink/85"
                    }`}
                  >
                    {m.body}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Detail reader */}
          {selected && (
            <Card className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-ink/15 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-heading text-xl font-extrabold text-ink">
                      {selected.sender_name}
                    </h2>
                    <Badge tone={selected.read ? "muted" : "accent"}>
                      {selected.read ? "Read" : "New"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm font-medium text-muted">
                    {selected.sender_email} ·{" "}
                    {new Date(selected.created_at).toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => toggleRead(selected, !selected.read)}
                  >
                    {selected.read ? (
                      <>
                        <Mail className="h-3.5 w-3.5" />
                        Mark unread
                      </>
                    ) : (
                      <>
                        <MailOpen className="h-3.5 w-3.5" />
                        Mark read
                      </>
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Delete message"
                    onClick={() => handleDelete(selected)}
                  >
                    <Trash2 className="h-4 w-4 text-red-700" />
                  </Button>
                </div>
              </div>

              <div className="whitespace-pre-line text-sm leading-relaxed text-ink">
                {selected.body}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t-2 border-ink/15">
                <a
                  href={`mailto:${selected.sender_email}?subject=${encodeURIComponent(
                    `Re: Your inquiry via Folio`
                  )}`}
                >
                  <Button variant="accent">
                    <Reply className="h-4 w-4" />
                    Reply via email
                  </Button>
                </a>
                {selected.read && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-muted">
                    <Check className="h-3.5 w-3.5" />
                    Marked as read
                  </span>
                )}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
