"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select, Textarea } from "@/components/ui/FormFields";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/ToastProvider";
import { useUnsavedChanges } from "@/hooks/useUnsavedChanges";
import { STUDIO_THEME } from "@/lib/constants";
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
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Mail,
  MapPin,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { cn, getContrastInk } from "@/lib/utils";
import { uploadCompressedImage } from "@/lib/client-upload";
import { getCloudinaryUrl } from "@/lib/media-url";

type TabId = "basics" | "skills" | "experience" | "services" | "testimonials";

interface ProfileEditorProps {
  bundle: PortfolioBundle;
  initialTab?: TabId;
}

export function ProfileEditor({
  bundle,
  initialTab = "basics",
}: ProfileEditorProps) {
  const router = useRouter();
  const toast = useToast();
  const [tab, setTab] = useState<TabId>(initialTab);

  // Basics state
  const [displayName, setDisplayName] = useState(bundle.profile.display_name);
  const [headline, setHeadline] = useState(bundle.profile.headline);
  const [bio, setBio] = useState(bundle.profile.bio);
  const [avatarUrl, setAvatarUrl] = useState(bundle.profile.avatar_url ?? "");
  const [avatarPublicId, setAvatarPublicId] = useState<string | null>(
    bundle.profile.avatar_public_id ?? null
  );
  const [cvUrl, setCvUrl] = useState(bundle.profile.cv_url ?? "");
  const [cvPublicId, setCvPublicId] = useState<string | null>(
    bundle.profile.cv_public_id ?? null
  );
  const [cvFilename, setCvFilename] = useState(bundle.profile.cv_filename ?? "");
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
  const [uploadingCv, setUploadingCv] = useState(false);

  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    JSON.stringify({
      displayName: bundle.profile.display_name,
      headline: bundle.profile.headline,
      bio: bundle.profile.bio,
      avatarUrl: bundle.profile.avatar_url ?? "",
      cvUrl: bundle.profile.cv_url ?? "",
      cvFilename: bundle.profile.cv_filename ?? "",
      location: bundle.profile.location,
      availability: bundle.profile.availability,
      contactEmail: bundle.profile.contact_email ?? "",
      links: Array.isArray(bundle.profile.links) ? bundle.profile.links : [],
    })
  );

  const isDirty = useMemo(() => {
    return (
      JSON.stringify({
        displayName,
        headline,
        bio,
        avatarUrl,
        cvUrl,
        cvFilename,
        location,
        availability,
        contactEmail,
        links,
      }) !== savedSnapshot
    );
  }, [
    displayName,
    headline,
    bio,
    avatarUrl,
    cvUrl,
    cvFilename,
    location,
    availability,
    contactEmail,
    links,
    savedSnapshot,
  ]);

  useUnsavedChanges(isDirty);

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

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const result = await uploadCompressedImage(file, "avatar");
      setAvatarUrl(result.url);
      setAvatarPublicId(result.public_id);
      toast.success("Avatar uploaded! Click Save profile to publish it.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleCvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf") {
      toast.error("Please upload a PDF file for your CV.");
      return;
    }
    setUploadingCv(true);
    try {
      const result = await uploadCompressedImage(file, "cv");
      setCvUrl(result.url);
      setCvPublicId(result.public_id);
      setCvFilename(file.name);
      toast.success("CV uploaded! Click Save profile to publish it.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "CV upload failed.");
    } finally {
      setUploadingCv(false);
    }
  }

  async function saveBasics(e: React.FormEvent) {
    e.preventDefault();
    setSavingBasics(true);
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
          cv_url: cvUrl.trim() || null,
          cv_public_id: cvUrl.trim() ? cvPublicId : null,
          cv_filename: cvUrl.trim() ? cvFilename.trim() || "CV.pdf" : "",
          location,
          availability,
          contact_email: contactEmail.trim(),
          links: cleanLinks,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error ?? "Failed to save profile.");
        return;
      }
      setLinks(cleanLinks);
      setSavedSnapshot(
        JSON.stringify({
          displayName,
          headline,
          bio,
          avatarUrl: avatarUrl.trim(),
          cvUrl: cvUrl.trim(),
          cvFilename: cvUrl.trim() ? cvFilename.trim() || "CV.pdf" : "",
          location,
          availability,
          contactEmail: contactEmail.trim(),
          links: cleanLinks,
        })
      );
      toast.success("Profile saved and live!");
      router.refresh();
    } catch {
      toast.error("Network error saving profile.");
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
      toast.error(data.error ?? "Could not add skill.");
      return;
    }
    setSkills((prev) => [...prev, data.item!]);
    setNewSkillName("");
    toast.success("Skill added!");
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
      toast.error(data.error ?? "Could not add experience.");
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
    toast.success("Experience entry added!");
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
      toast.error(data.error ?? "Could not add service.");
      return;
    }
    setServices((prev) => [...prev, data.item!]);
    setSrvTitle("");
    setSrvPrice("");
    setSrvDelivery("");
    setSrvDesc("");
    toast.success("Service added!");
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
      toast.error(data.error ?? "Could not add testimonial.");
      return;
    }
    setTestimonials((prev) => [...prev, data.item!]);
    setTstAuthor("");
    setTstRole("");
    setTstCompany("");
    setTstQuote("");
    toast.success("Testimonial added!");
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
    toast.info("Order updated.");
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
      toast.error("Could not remove item.");
      return;
    }
    if (kind === "skill") setSkills((p) => p.filter((x) => x.id !== id));
    if (kind === "experience") setExperiences((p) => p.filter((x) => x.id !== id));
    if (kind === "service") setServices((p) => p.filter((x) => x.id !== id));
    if (kind === "testimonial") setTestimonials((p) => p.filter((x) => x.id !== id));
    toast.success("Removed.");
  }

  const tabs: Array<{ id: TabId; label: string; count?: number }> = [
    { id: "basics", label: "Basics & CV" },
    { id: "skills", label: "Skills", count: skills.length },
    { id: "experience", label: "Experience", count: experiences.length },
    { id: "services", label: "Services", count: services.length },
    { id: "testimonials", label: "Testimonials", count: testimonials.length },
  ];

  const palette =
    bundle.profile.mode === "dark" ? STUDIO_THEME.dark : STUDIO_THEME.light;
  const accent = bundle.profile.accent || STUDIO_THEME.defaultAccent;
  const accentInk = getContrastInk(accent);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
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

        {isDirty && (
          <Badge tone="accent" className="shrink-0">
            Unsaved changes
          </Badge>
        )}
      </div>

      {tab === "basics" && (
        <div className="grid gap-6 xl:grid-cols-12 items-start">
          <Card className="xl:col-span-7">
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
                <Label htmlFor="p-avatar">Avatar image</Label>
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
                    className="flex-1 min-w-[180px]"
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

              {/* Optional Downloadable CV (PDF) */}
              <div className="rounded-[16px] border-2 border-ink bg-surface-alt p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <Label htmlFor="p-cv" className="mb-0">
                      Downloadable CV / Resume (PDF, optional)
                    </Label>
                    <p className="text-xs text-muted">
                      Adds a &ldquo;Download CV&rdquo; button right on your public
                      portfolio hero.
                    </p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] border-2 border-ink bg-surface px-3.5 py-2 text-xs font-extrabold text-ink hover:bg-white">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingCv ? "Uploading..." : cvUrl ? "Replace PDF" : "Upload PDF"}
                    <input
                      type="file"
                      accept="application/pdf"
                      className="sr-only"
                      onChange={handleCvUpload}
                      disabled={uploadingCv}
                    />
                  </label>
                </div>

                {cvUrl ? (
                  <div className="flex items-center justify-between gap-3 rounded-[12px] border-2 border-ink bg-white px-3.5 py-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="h-4 w-4 shrink-0 text-ink" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-ink">
                          {cvFilename || "Resume.pdf"}
                        </p>
                        <a
                          href={cvUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-bold text-muted hover:text-ink hover:underline"
                        >
                          Preview uploaded PDF
                        </a>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label="Remove CV"
                      onClick={() => {
                        setCvUrl("");
                        setCvPublicId(null);
                        setCvFilename("");
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-red-700" />
                    </Button>
                  </div>
                ) : (
                  <Input
                    id="p-cv"
                    value={cvUrl}
                    onChange={(e) => {
                      setCvUrl(e.target.value);
                      setCvPublicId(null);
                      if (!cvFilename) setCvFilename("CV.pdf");
                    }}
                    placeholder="Or paste a direct PDF link (https://...)"
                  />
                )}
              </div>

              {/* Social & external links */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <Label className="mb-0">Social &amp; external links</Label>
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

          {/* Desktop Live Preview beside Profile Editor */}
          <div className="hidden xl:block xl:col-span-5 xl:sticky xl:top-20">
            <div className="folio-card overflow-hidden">
              <div className="flex items-center justify-between border-b-2 border-ink bg-surface-alt px-4 py-2.5">
                <span className="font-mono text-xs font-bold text-ink">
                  Live hero preview · /{bundle.profile.username}
                </span>
                <span className="text-[11px] font-bold text-muted">Studio Block</span>
              </div>
              <div
                className="p-5 space-y-4"
                style={{ backgroundColor: palette.bg, color: palette.ink }}
              >
                <div
                  className="p-5 space-y-4"
                  style={{
                    backgroundColor: palette.surface,
                    border: `2px solid ${palette.border}`,
                    borderRadius: "20px",
                    boxShadow: `4px 4px 0 ${palette.border}`,
                  }}
                >
                  <div className="flex items-center gap-3.5">
                    {avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={getCloudinaryUrl(avatarUrl, "avatar") ?? avatarUrl}
                        alt={displayName || "Avatar"}
                        className="h-14 w-14 rounded-[16px] object-cover border-2"
                        style={{ borderColor: palette.border }}
                      />
                    ) : (
                      <div
                        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[16px] border-2 text-xl font-extrabold"
                        style={{
                          backgroundColor: accent,
                          color: accentInk,
                          borderColor: palette.border,
                        }}
                      >
                        {(displayName || "F").slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: palette.surfaceAlt,
                          color: palette.ink,
                          border: `1.5px solid ${palette.border}`,
                        }}
                      >
                        {availability === "open" ? (
                          <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Clock className="h-3 w-3 text-amber-600" />
                        )}
                        {availability === "open" ? "Open to work" : "Currently booked"}
                      </span>
                      {location && (
                        <p
                          className="mt-1 flex items-center gap-1 text-xs font-semibold truncate"
                          style={{ color: palette.muted }}
                        >
                          <MapPin className="h-3 w-3 shrink-0" />
                          {location}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <p className="font-heading text-2xl font-extrabold leading-tight">
                      {displayName || "Your Name"}
                    </p>
                    <p
                      className="mt-1.5 text-sm leading-relaxed"
                      style={{ color: palette.muted }}
                    >
                      {headline || "Write a punchy one-line pitch for buyers."}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs font-extrabold"
                      style={{
                        backgroundColor: accent,
                        color: accentInk,
                        borderColor: palette.border,
                      }}
                    >
                      <Mail className="h-3.5 w-3.5" />
                      Contact via email
                    </span>
                    {cvUrl && (
                      <span
                        className="inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-2 text-xs font-bold"
                        style={{
                          backgroundColor: palette.surfaceAlt,
                          color: palette.ink,
                          borderColor: palette.border,
                        }}
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download CV
                      </span>
                    )}
                  </div>
                </div>

                {bio && (
                  <div
                    className="p-4 text-xs leading-relaxed line-clamp-4"
                    style={{
                      backgroundColor: palette.surface,
                      color: palette.ink,
                      border: `2px solid ${palette.border}`,
                      borderRadius: "16px",
                    }}
                  >
                    {bio}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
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
              <EmptyState
                title="No skills listed yet"
                description="Add your core tools and specialties so buyers immediately know how you work."
              />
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
              <EmptyState
                title="No experience entries yet"
                description="Add studios, retainers, or teams you've partnered with to build buyer trust."
              />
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
              Services &amp; pricing ({services.length})
            </h2>
            {services.length === 0 ? (
              <EmptyState
                title="No services offered yet"
                description="Add transparent packages and starting prices so qualified buyers reach out faster."
              />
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
              <EmptyState
                title="No testimonials yet"
                description="Social proof converts buyers fast. Paste a short quote from a happy client."
              />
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
