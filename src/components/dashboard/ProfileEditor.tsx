"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select, Textarea } from "@/components/ui/FormFields";
import { Badge } from "@/components/ui/Badge";
import type {
  AvailabilityStatus,
  Experience,
  PortfolioBundle,
  Service,
  Skill,
  SkillLevel,
  SocialLink,
  Testimonial,
} from "@/types/folio";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { uploadCompressedImage } from "@/lib/client-upload";
import { getCloudinaryUrl } from "@/lib/media-url";

type TabId = "basics" | "skills" | "experience" | "services" | "testimonials";

interface ProfileEditorProps {
  bundle: PortfolioBundle;
}

export function ProfileEditor({ bundle }: ProfileEditorProps) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("basics");
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  // Basics state
  const [displayName, setDisplayName] = useState(bundle.profile.display_name);
  const [headline, setHeadline] = useState(bundle.profile.headline);
  const [bio, setBio] = useState(bundle.profile.bio);
  const [avatarUrl, setAvatarUrl] = useState(bundle.profile.avatar_url ?? "");
  const [avatarPublicId, setAvatarPublicId] = useState<string | null>(
    bundle.profile.avatar_public_id ?? null
  );
  const [location, setLocation] = useState(bundle.profile.location);
  const [availability, setAvailability] = useState<AvailabilityStatus>(
    bundle.profile.availability
  );
  const [contactEmail, setContactEmail] = useState(
    bundle.profile.contact_email ?? ""
  );
  const [links, setLinks] = useState<SocialLink[]>(
    Array.isArray(bundle.profile.links) ? bundle.profile.links : []
  );
  const [savingBasics, setSavingBasics] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Lists state
  const [skills, setSkills] = useState<Skill[]>(bundle.skills);
  const [experiences, setExperiences] = useState<Experience[]>(bundle.experiences);
  const [services, setServices] = useState<Service[]>(bundle.services);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(bundle.testimonials);

  // New item forms
  const [newSkillName, setNewSkillName] = useState("");
  const [newSkillLevel, setNewSkillLevel] = useState<SkillLevel>("proficient");
  const [newSkillCat, setNewSkillCat] = useState("Core");

  const [expRole, setExpRole] = useState("");
  const [expCompany, setExpCompany] = useState("");
  const [expLocation, setExpLocation] = useState("");
  const [expStart, setExpStart] = useState("");
  const [expEnd, setExpEnd] = useState("");
  const [expCurrent, setExpCurrent] = useState(false);
  const [expDesc, setExpDesc] = useState("");

  const [srvTitle, setSrvTitle] = useState("");
  const [srvPrice, setSrvPrice] = useState("");
  const [srvDelivery, setSrvDelivery] = useState("");
  const [srvDesc, setSrvDesc] = useState("");

  const [tstAuthor, setTstAuthor] = useState("");
  const [tstRole, setTstRole] = useState("");
  const [tstCompany, setTstCompany] = useState("");
  const [tstQuote, setTstQuote] = useState("");

  function flash(type: "ok" | "err", text: string) {
    setStatusMsg({ type, text });
    if (type === "ok") {
      setTimeout(() => setStatusMsg(null), 3200);
    }
  }

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setStatusMsg(null);
    try {
      const result = await uploadCompressedImage(file, "avatar");
      setAvatarUrl(result.url);
      setAvatarPublicId(result.public_id);
      flash("ok", "Avatar uploaded to Cloudinary. Click Save profile to publish it.");
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function saveBasics(e: React.FormEvent) {
    e.preventDefault();
    setSavingBasics(true);
    setStatusMsg(null);
    try {
      const cleanLinks = links.filter((l) => l.label.trim() && l.url.trim());
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          display_name: displayName,
          headline,
          bio,
          avatar_url: avatarUrl.trim() || null,
          avatar_public_id: avatarUrl.trim() ? avatarPublicId : null,
          location,
          availability,
          contact_email: contactEmail.trim(),
          links: cleanLinks,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        flash("err", data.error ?? "Failed to save profile.");
        return;
      }
      flash("ok", "Profile updated!");
      router.refresh();
    } catch {
      flash("err", "Network error saving profile.");
    } finally {
      setSavingBasics(false);
    }
  }

  async function createSkill(e: React.FormEvent) {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    const res = await fetch("/api/profile/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "skill",
        name: newSkillName,
        level: newSkillLevel,
        category: newSkillCat,
      }),
    });
    const data = (await res.json()) as { item?: Skill; error?: string };
    if (!res.ok || !data.item) {
      flash("err", data.error ?? "Could not add skill.");
      return;
    }
    setSkills((prev) => [...prev, data.item!]);
    setNewSkillName("");
    flash("ok", "Skill added.");
  }

  async function createExperience(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/profile/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "experience",
        role: expRole,
        company: expCompany,
        location: expLocation,
        start_date: expStart,
        end_date: expCurrent ? null : expEnd || null,
        current: expCurrent,
        description: expDesc,
      }),
    });
    const data = (await res.json()) as { item?: Experience; error?: string };
    if (!res.ok || !data.item) {
      flash("err", data.error ?? "Could not add experience.");
      return;
    }
    setExperiences((prev) => [...prev, data.item!]);
    setExpRole("");
    setExpCompany("");
    setExpLocation("");
    setExpStart("");
    setExpEnd("");
    setExpCurrent(false);
    setExpDesc("");
    flash("ok", "Experience added.");
  }

  async function createService(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/profile/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "service",
        title: srvTitle,
        starting_price: srvPrice,
        delivery_time: srvDelivery,
        description: srvDesc,
      }),
    });
    const data = (await res.json()) as { item?: Service; error?: string };
    if (!res.ok || !data.item) {
      flash("err", data.error ?? "Could not add service.");
      return;
    }
    setServices((prev) => [...prev, data.item!]);
    setSrvTitle("");
    setSrvPrice("");
    setSrvDelivery("");
    setSrvDesc("");
    flash("ok", "Service added.");
  }

  async function createTestimonial(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/profile/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "testimonial",
        author_name: tstAuthor,
        author_role: tstRole,
        company: tstCompany,
        quote: tstQuote,
      }),
    });
    const data = (await res.json()) as { item?: Testimonial; error?: string };
    if (!res.ok || !data.item) {
      flash("err", data.error ?? "Could not add testimonial.");
      return;
    }
    setTestimonials((prev) => [...prev, data.item!]);
    setTstAuthor("");
    setTstRole("");
    setTstCompany("");
    setTstQuote("");
    flash("ok", "Testimonial added.");
  }

  async function reorderList<T extends { id: string }>(
    kind: "skill" | "experience" | "service" | "testimonial",
    list: T[],
    setter: (next: T[]) => void,
    index: number,
    delta: -1 | 1
  ) {
    const target = index + delta;
    if (target < 0 || target >= list.length) return;
    const copy = [...list];
    const [moved] = copy.splice(index, 1);
    if (!moved) return;
    copy.splice(target, 0, moved);
    setter(copy);
    await fetch("/api/profile/items", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, orderedIds: copy.map((x) => x.id) }),
    });
  }

  async function deleteItem(
    kind: "skill" | "experience" | "service" | "testimonial",
    id: string
  ) {
    const res = await fetch(
      `/api/profile/items?kind=${encodeURIComponent(kind)}&id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      flash("err", "Could not remove item.");
      return;
    }
    if (kind === "skill") setSkills((p) => p.filter((x) => x.id !== id));
    if (kind === "experience") setExperiences((p) => p.filter((x) => x.id !== id));
    if (kind === "service") setServices((p) => p.filter((x) => x.id !== id));
    if (kind === "testimonial") setTestimonials((p) => p.filter((x) => x.id !== id));
    flash("ok", "Removed.");
  }

  const tabs: Array<{ id: TabId; label: string; count?: number }> = [
    { id: "basics", label: "Basics & Links" },
    { id: "skills", label: "Skills", count: skills.length },
    { id: "experience", label: "Experience", count: experiences.length },
    { id: "services", label: "Services", count: services.length },
    { id: "testimonials", label: "Testimonials", count: testimonials.length },
  ];

  return (
    <div className="space-y-6">
      {/* High-contrast accessible tab bar (VIXEN: unmistakable active vs inactive state) */}
      <div
        role="tablist"
        aria-label="Profile editor sections"
        className="flex flex-wrap gap-2"
      >
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-[14px] border-2 border-ink px-4 py-2 text-sm font-bold cursor-pointer transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                active
                  ? "bg-ink text-surface shadow-[3px_3px_0_#FF5A36]"
                  : "bg-surface text-ink hover:bg-surface-alt"
              )}
            >
              <span>{t.label}</span>
              {t.count !== undefined && (
                <span
                  className={cn(
                    "tabular-nums rounded-full px-1.5 py-0.2 text-[11px] font-extrabold",
                    active ? "bg-accent text-accent-ink" : "bg-canvas text-ink"
                  )}
                >
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {statusMsg && (
        <div
          role={statusMsg.type === "err" ? "alert" : "status"}
          className={cn(
            "flex items-center gap-2.5 rounded-[14px] border-2 border-ink px-4 py-3 text-sm font-bold",
            statusMsg.type === "ok"
              ? "bg-emerald-200 text-ink"
              : "bg-red-100 text-red-950"
          )}
        >
          {statusMsg.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-700" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {tab === "basics" && (
        <Card>
          <form onSubmit={saveBasics} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <Label htmlFor="p-name">Display name</Label>
                <Input
                  id="p-name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Maya Lin"
                  required
                />
              </div>
              <div>
                <Label htmlFor="p-location">Location</Label>
                <Input
                  id="p-location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Lagos, NG · Remote"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="p-headline">Headline</Label>
              <Input
                id="p-headline"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Product Designer building high-converting mobile apps"
                maxLength={160}
              />
            </div>

            <div>
              <Label htmlFor="p-bio">About / Bio</Label>
              <Textarea
                id="p-bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell buyers what you specialize in, who you work with best, and what outcomes you deliver."
                rows={4}
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <Label htmlFor="p-availability">Availability badge</Label>
                <Select
                  id="p-availability"
                  value={availability}
                  onChange={(e) =>
                    setAvailability(e.target.value as AvailabilityStatus)
                  }
                >
                  <option value="open">Open to work</option>
                  <option value="busy">Busy / Booked</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="p-contact-email">Public contact email</Label>
                <Input
                  id="p-contact-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="hello@yourstudio.com"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="p-avatar">Avatar image (Cloudinary)</Label>
              <div className="flex flex-wrap items-center gap-3">
                {avatarUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={getCloudinaryUrl(avatarUrl, "avatar") ?? avatarUrl}
                    alt={displayName || "Avatar preview"}
                    className="h-12 w-12 shrink-0 rounded-xl border-2 border-ink object-cover"
                  />
                )}
                <Input
                  id="p-avatar"
                  value={avatarUrl}
                  onChange={(e) => {
                    setAvatarUrl(e.target.value);
                    setAvatarPublicId(null);
                  }}
                  placeholder="https://... or upload an image"
                  className="flex-1 min-w-[200px]"
                />
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-[14px] border-2 border-ink bg-surface px-4 py-2.5 text-sm font-bold text-ink hover:bg-surface-alt">
                  <Upload className="h-4 w-4" />
                  {uploadingAvatar ? "Uploading..." : "Upload"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/avif"
                    className="sr-only"
                    onChange={handleAvatarUpload}
                    disabled={uploadingAvatar}
                  />
                </label>
              </div>
            </div>

            {/* Social & external links */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <Label className="mb-0">Social & external links</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setLinks((prev) => [...prev, { label: "", url: "" }])
                  }
                >
                  <Plus className="h-4 w-4" />
                  Add link
                </Button>
              </div>
              <div className="space-y-2.5">
                {links.map((link, idx) => (
                  <div key={idx} className="grid gap-2 sm:grid-cols-12">
                    <Input
                      className="sm:col-span-4"
                      placeholder="Label (e.g. X, GitHub)"
                      value={link.label}
                      onChange={(e) =>
                        setLinks((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, label: e.target.value } : item
                          )
                        )
                      }
                    />
                    <Input
                      className="sm:col-span-7"
                      placeholder="https://x.com/yourhandle"
                      value={link.url}
                      onChange={(e) =>
                        setLinks((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, url: e.target.value } : item
                          )
                        )
                      }
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label="Remove link"
                      className="sm:col-span-1"
                      onClick={() =>
                        setLinks((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <Button type="submit" variant="accent" size="lg" disabled={savingBasics}>
                <Save className="h-4 w-4" />
                {savingBasics ? "Saving..." : "Save profile"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {tab === "skills" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <h2 className="font-heading text-lg font-extrabold mb-4">Add a skill</h2>
            <form onSubmit={createSkill} className="space-y-4">
              <div>
                <Label htmlFor="sk-name">Skill name</Label>
                <Input
                  id="sk-name"
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                  placeholder="Figma, React, DaVinci Resolve"
                  required
                />
              </div>
              <div>
                <Label htmlFor="sk-level">Proficiency level</Label>
                <Select
                  id="sk-level"
                  value={newSkillLevel}
                  onChange={(e) => setNewSkillLevel(e.target.value as SkillLevel)}
                >
                  <option value="expert">Expert</option>
                  <option value="proficient">Proficient</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="beginner">Beginner</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="sk-cat">Category</Label>
                <Input
                  id="sk-cat"
                  value={newSkillCat}
                  onChange={(e) => setNewSkillCat(e.target.value)}
                  placeholder="Design, Engineering, Video"
                />
              </div>
              <Button type="submit" variant="accent" className="w-full">
                <Plus className="h-4 w-4" />
                Add skill
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-7">
            <h2 className="font-heading text-lg font-extrabold mb-4">
              Your skills ({skills.length})
            </h2>
            {skills.length === 0 ? (
              <p className="text-sm text-muted">
                No skills yet. Add your core tools and specialties so buyers know how you
                work.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {skills.map((s, idx) => (
                  <li
                    key={s.id}
                    className="flex items-center justify-between gap-3 rounded-[14px] border-2 border-ink bg-white px-4 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-bold text-ink">{s.name}</p>
                      <p className="text-xs text-muted">
                        {s.category} · {s.level}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Move ${s.name} up`}
                        disabled={idx === 0}
                        onClick={() => reorderList("skill", skills, setSkills, idx, -1)}
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Move ${s.name} down`}
                        disabled={idx === skills.length - 1}
                        onClick={() => reorderList("skill", skills, setSkills, idx, 1)}
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Remove ${s.name}`}
                        onClick={() => deleteItem("skill", s.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {tab === "experience" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <h2 className="font-heading text-lg font-extrabold mb-4">
              Add experience
            </h2>
            <form onSubmit={createExperience} className="space-y-3.5">
              <div>
                <Label htmlFor="ex-role">Role</Label>
                <Input
                  id="ex-role"
                  value={expRole}
                  onChange={(e) => setExpRole(e.target.value)}
                  placeholder="Senior Brand Designer"
                  required
                />
              </div>
              <div>
                <Label htmlFor="ex-company">Company or client</Label>
                <Input
                  id="ex-company"
                  value={expCompany}
                  onChange={(e) => setExpCompany(e.target.value)}
                  placeholder="Northstar Studio"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="ex-start">Start</Label>
                  <Input
                    id="ex-start"
                    value={expStart}
                    onChange={(e) => setExpStart(e.target.value)}
                    placeholder="2023"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="ex-end">End</Label>
                  <Input
                    id="ex-end"
                    value={expCurrent ? "Present" : expEnd}
                    onChange={(e) => setExpEnd(e.target.value)}
                    placeholder="2025"
                    disabled={expCurrent}
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={expCurrent}
                  onChange={(e) => setExpCurrent(e.target.checked)}
                  className="h-4 w-4 accent-ink"
                />
                I currently work here
              </label>
              <div>
                <Label htmlFor="ex-loc">Location (optional)</Label>
                <Input
                  id="ex-loc"
                  value={expLocation}
                  onChange={(e) => setExpLocation(e.target.value)}
                  placeholder="Remote"
                />
              </div>
              <div>
                <Label htmlFor="ex-desc">Summary</Label>
                <Textarea
                  id="ex-desc"
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  placeholder="Key responsibilities and measurable outcomes."
                  rows={3}
                />
              </div>
              <Button type="submit" variant="accent" className="w-full">
                <Plus className="h-4 w-4" />
                Add entry
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-7">
            <h2 className="font-heading text-lg font-extrabold mb-4">
              Timeline ({experiences.length})
            </h2>
            {experiences.length === 0 ? (
              <p className="text-sm text-muted">
                No experience entries yet. Add studios, retainers, or teams you&apos;ve
                worked with.
              </p>
            ) : (
              <ul className="space-y-3">
                {experiences.map((ex, idx) => (
                  <li
                    key={ex.id}
                    className="flex items-start justify-between gap-3 rounded-[14px] border-2 border-ink bg-white p-4"
                  >
                    <div>
                      <p className="font-heading text-base font-extrabold text-ink">
                        {ex.role} · {ex.company}
                      </p>
                      <p className="text-xs font-semibold text-muted">
                        {ex.start_date} – {ex.current ? "Present" : ex.end_date || "Present"}
                        {ex.location ? ` · ${ex.location}` : ""}
                      </p>
                      {ex.description && (
                        <p className="mt-2 text-sm text-ink/90">{ex.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Move ${ex.role} up`}
                        disabled={idx === 0}
                        onClick={() =>
                          reorderList("experience", experiences, setExperiences, idx, -1)
                        }
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Move ${ex.role} down`}
                        disabled={idx === experiences.length - 1}
                        onClick={() =>
                          reorderList("experience", experiences, setExperiences, idx, 1)
                        }
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Remove ${ex.role}`}
                        onClick={() => deleteItem("experience", ex.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {tab === "services" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <h2 className="font-heading text-lg font-extrabold mb-4">
              Add a service
            </h2>
            <form onSubmit={createService} className="space-y-3.5">
              <div>
                <Label htmlFor="sv-title">Service title</Label>
                <Input
                  id="sv-title"
                  value={srvTitle}
                  onChange={(e) => setSrvTitle(e.target.value)}
                  placeholder="Landing Page Redesign"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="sv-price">Starting price</Label>
                  <Input
                    id="sv-price"
                    value={srvPrice}
                    onChange={(e) => setSrvPrice(e.target.value)}
                    placeholder="$1,800"
                  />
                </div>
                <div>
                  <Label htmlFor="sv-time">Typical timeline</Label>
                  <Input
                    id="sv-time"
                    value={srvDelivery}
                    onChange={(e) => setSrvDelivery(e.target.value)}
                    placeholder="2 weeks"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="sv-desc">What&apos;s included</Label>
                <Textarea
                  id="sv-desc"
                  value={srvDesc}
                  onChange={(e) => setSrvDesc(e.target.value)}
                  placeholder="Scope, deliverables, and revision rounds."
                  rows={3}
                />
              </div>
              <Button type="submit" variant="accent" className="w-full">
                <Plus className="h-4 w-4" />
                Add service
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-7">
            <h2 className="font-heading text-lg font-extrabold mb-4">
              Services & pricing ({services.length})
            </h2>
            {services.length === 0 ? (
              <p className="text-sm text-muted">
                Add transparent packages and starting prices so qualified buyers reach out
                faster.
              </p>
            ) : (
              <ul className="space-y-3">
                {services.map((sv) => (
                  <li
                    key={sv.id}
                    className="flex items-start justify-between gap-3 rounded-[14px] border-2 border-ink bg-white p-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-heading text-base font-extrabold text-ink">
                          {sv.title}
                        </p>
                        {sv.starting_price && (
                          <Badge tone="accent" className="tabular-nums">
                            From {sv.starting_price}
                          </Badge>
                        )}
                      </div>
                      {sv.delivery_time && (
                        <p className="mt-1 text-xs font-semibold text-muted">
                          Delivery: {sv.delivery_time}
                        </p>
                      )}
                      {sv.description && (
                        <p className="mt-2 text-sm text-ink/90">{sv.description}</p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove ${sv.title}`}
                      onClick={() => deleteItem("service", sv.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {tab === "testimonials" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <h2 className="font-heading text-lg font-extrabold mb-4">
              Add a testimonial
            </h2>
            <form onSubmit={createTestimonial} className="space-y-3.5">
              <div>
                <Label htmlFor="ts-author">Client name</Label>
                <Input
                  id="ts-author"
                  value={tstAuthor}
                  onChange={(e) => setTstAuthor(e.target.value)}
                  placeholder="Tunde Adeyemi"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="ts-role">Role</Label>
                  <Input
                    id="ts-role"
                    value={tstRole}
                    onChange={(e) => setTstRole(e.target.value)}
                    placeholder="Founder"
                  />
                </div>
                <div>
                  <Label htmlFor="ts-company">Company</Label>
                  <Input
                    id="ts-company"
                    value={tstCompany}
                    onChange={(e) => setTstCompany(e.target.value)}
                    placeholder="Kora Studio"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="ts-quote">Quote</Label>
                <Textarea
                  id="ts-quote"
                  value={tstQuote}
                  onChange={(e) => setTstQuote(e.target.value)}
                  placeholder="What did they love about working with you?"
                  rows={4}
                  required
                />
              </div>
              <Button type="submit" variant="accent" className="w-full">
                <Plus className="h-4 w-4" />
                Add testimonial
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-7">
            <h2 className="font-heading text-lg font-extrabold mb-4">
              Client testimonials ({testimonials.length})
            </h2>
            {testimonials.length === 0 ? (
              <p className="text-sm text-muted">
                Social proof converts buyers. Paste a short quote from a past client.
              </p>
            ) : (
              <ul className="space-y-3">
                {testimonials.map((t) => (
                  <li
                    key={t.id}
                    className="flex items-start justify-between gap-3 rounded-[14px] border-2 border-ink bg-white p-4"
                  >
                    <div>
                      <p className="text-sm italic text-ink">&ldquo;{t.quote}&rdquo;</p>
                      <p className="mt-2 text-xs font-bold text-muted">
                        — {t.author_name}
                        {t.author_role ? `, ${t.author_role}` : ""}
                        {t.company ? ` @ ${t.company}` : ""}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove quote from ${t.author_name}`}
                      onClick={() => deleteItem("testimonial", t.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
