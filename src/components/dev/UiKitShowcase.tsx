"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { Combobox } from "@/components/ui/Combobox";
import { ColorPicker } from "@/components/ui/ColorPicker";
import { ActionMenu } from "@/components/ui/ActionMenu";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Input, Label } from "@/components/ui/FormFields";
import { LayoutTemplate, Monitor, Palette, Smartphone, Type } from "lucide-react";

const TEST_WIDTHS = [
  { label: "280px (Narrow card)", width: "280px" },
  { label: "320px (Small phone)", width: "320px" },
  { label: "480px (Sidebar panel)", width: "480px" },
  { label: "100% (Full)", width: "100%" },
] as const;

export function UiKitShowcase() {
  const [dark, setDark] = useState(false);
  const [outlines, setOutlines] = useState<"hairline" | "standard" | "bold">("standard");
  const [corners, setCorners] = useState<"sharp" | "soft" | "round">("soft");
  const [tab, setTab] = useState<"look" | "layout" | "content">("look");
  const [longOpt, setLongOpt] = useState<"a" | "b" | "c">("a");
  const [vp, setVp] = useState<"desktop" | "mobile">("desktop");
  const [selectVal, setSelectVal] = useState("contact_form");
  const [comboVal, setComboVal] = useState("typescript");
  const [pickedColor, setPickedColor] = useState("#FF5A36");
  const confirm = useConfirm();

  return (
    <div className={dark ? "dark min-h-screen bg-canvas text-ink p-4 sm:p-8" : "min-h-screen bg-canvas text-ink p-4 sm:p-8"}>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge tone="accent">Dev-Only UI Stress Kit</Badge>
            <h1 className="mt-2 font-heading text-2xl sm:text-3xl font-extrabold">
              Folio Control Robustness &amp; No-Clip Audit
            </h1>
          </div>
          <Button variant="secondary" onClick={() => setDark((d) => !d)}>
            Theme: {dark ? "Dark" : "Light"}
          </Button>
        </div>

        {TEST_WIDTHS.map((frame) => (
          <Card key={frame.label} compact className="space-y-4">
            <p className="font-mono text-xs font-extrabold uppercase tracking-wider text-muted">
              Container width: {frame.label}
            </p>
            <div
              style={{ width: frame.width, maxWidth: "100%" }}
              className="space-y-4 rounded-[16px] border-2 border-dashed border-ink/40 bg-canvas/50 p-3"
            >
              <div>
                <Label>Panel Tabs (framed)</Label>
                <SegmentedControl
                  ariaLabel="Panel tabs"
                  roleMode="tablist"
                  framed
                  value={tab}
                  onChange={setTab}
                  options={[
                    { value: "look", label: "Look", icon: <Palette className="h-4 w-4" /> },
                    { value: "layout", label: "Layout", icon: <LayoutTemplate className="h-4 w-4" /> },
                    { value: "content", label: "Content", icon: <Type className="h-4 w-4" /> },
                  ]}
                />
              </div>

              <div>
                <Label>Outlines (previously clipped Standard)</Label>
                <SegmentedControl
                  ariaLabel="Outlines"
                  tone="accent"
                  value={outlines}
                  onChange={setOutlines}
                  options={[
                    { value: "hairline", label: "Hairline" },
                    { value: "standard", label: "Standard" },
                    { value: "bold", label: "Bold" },
                  ]}
                />
              </div>

              <div>
                <Label>Corners</Label>
                <SegmentedControl
                  ariaLabel="Corners"
                  tone="accent"
                  value={corners}
                  onChange={setCorners}
                  options={[
                    { value: "sharp", label: "Sharp" },
                    { value: "soft", label: "Soft" },
                    { value: "round", label: "Round" },
                  ]}
                />
              </div>

              <div>
                <Label>Very Long Stress Labels</Label>
                <SegmentedControl
                  ariaLabel="Long stress options"
                  minItemWidth={140}
                  value={longOpt}
                  onChange={setLongOpt}
                  options={[
                    { value: "a", label: "Ultra-Wide Editorial Grid" },
                    { value: "b", label: "Benutzerfreundlichkeit" },
                    { value: "c", label: "Comfortable Default Spacing" },
                  ]}
                />
              </div>

              <div>
                <Label>Viewport Toggle</Label>
                <SegmentedControl
                  ariaLabel="Viewport"
                  value={vp}
                  onChange={setVp}
                  options={[
                    { value: "desktop", label: "Desktop", icon: <Monitor className="h-3.5 w-3.5" /> },
                    { value: "mobile", label: "375px", icon: <Smartphone className="h-3.5 w-3.5" /> },
                  ]}
                />
              </div>

              <div>
                <Label htmlFor={`prefix-${frame.label}`}>Prefixed Input</Label>
                <div className="flex flex-col sm:flex-row items-stretch overflow-hidden rounded-[14px] border-2 border-ink bg-surface">
                  <span className="flex items-center border-b-2 sm:border-b-0 sm:border-r-2 border-ink bg-surface-alt px-3.5 py-2 font-mono text-xs font-bold whitespace-nowrap text-muted">
                    folio.studio/
                  </span>
                  <Input
                    id={`prefix-${frame.label}`}
                    defaultValue="very-long-freelancer-username"
                    className="border-0 rounded-none min-w-0 flex-1"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button variant="primary" size="sm">Save &amp; Publish Portfolio</Button>
                <Button variant="secondary" size="sm">Preview as Visitor</Button>
                <Badge tone="accent">WCAG 6.4:1 AA+</Badge>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Custom Select (Radix)</Label>
                  <CustomSelect
                    ariaLabel="Custom select sample"
                    value={selectVal}
                    onValueChange={setSelectVal}
                    options={[
                      { value: "contact_form", label: "Scroll to contact form" },
                      { value: "email", label: "Open direct email (mailto)" },
                      { value: "calendar", label: "External booking calendar" },
                    ]}
                  />
                </div>
                <div>
                  <Label>Searchable Combobox (Radix)</Label>
                  <Combobox
                    ariaLabel="Searchable combobox sample"
                    value={comboVal}
                    onValueChange={setComboVal}
                    options={[
                      { value: "typescript", label: "TypeScript" },
                      { value: "python", label: "Python" },
                      { value: "rust", label: "Rust" },
                      { value: "go", label: "Go" },
                    ]}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-[200px]">
                  <Label>Custom Color Picker (Radix)</Label>
                  <ColorPicker
                    ariaLabel="Sample color picker"
                    value={pickedColor}
                    onChange={setPickedColor}
                  />
                </div>
                <ActionMenu
                  ariaLabel="Sample actions"
                  trigger={
                    <Button variant="secondary" size="sm">
                      Actions menu
                    </Button>
                  }
                  items={[
                    { id: "dup", label: "Duplicate item", onSelect: () => {} },
                    { id: "del", label: "Delete item", danger: true, onSelect: () => {} },
                  ]}
                />
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() =>
                    void confirm({
                      title: "Delete sample item?",
                      description: "This uses the accessible Studio Block ConfirmDialog.",
                      confirmLabel: "Delete",
                      tone: "danger",
                    })
                  }
                >
                  Open Confirm Dialog
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
