"use client";

import { Icon } from "@bklitui/icons";
import { type ReactNode, useEffect, useId } from "react";
import {
  SegmentedField,
  SliderField,
  ToggleField,
} from "@/components/docs/customize/customize-fields";
import { SnapDrawer, type SnapDrawerSide } from "@/components/snap/snap-drawer";
import { SnapZoomMinimap } from "@/components/snap/snap-zoom-minimap";
import { Button } from "@/components/ui/button";
import { DrawerPanel } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import type { SnapDataset } from "@/lib/snap/dataset";
import {
  normalizeSnapPose,
  SNAP_FLAT_POSE,
  SNAP_POSE_LIMITS,
  SNAP_VIEW_POSES,
  SNAP_VIEW_PRESETS,
  type SnapPose,
  type SnapViewPreset,
} from "@/lib/snap/perspective";
import type { SnapTheme } from "@/lib/snap/themes";
import {
  type SetSnapSettings,
  SNAP_FORMATS,
  SNAP_PADDINGS,
  type SnapFormat,
  type SnapSettings,
} from "@/lib/snap/url-state";

const FORMAT_OPTIONS = (Object.keys(SNAP_FORMATS) as SnapFormat[]).map(
  (key) => ({ value: key, label: SNAP_FORMATS[key].ratio })
);
const PADDING_OPTIONS = SNAP_PADDINGS.map((value) => ({
  value: String(value),
  label: String(value),
}));
const PRESET_OPTIONS = SNAP_VIEW_PRESETS.map((view) => ({
  value: view,
  label: SNAP_VIEW_POSES[view].short,
}));

const degrees = (value: number) => `${value}°`;
const times = (value: number) => `${value.toFixed(2)}×`;

const POSE_SLIDERS = [
  { key: "rx", label: "Tilt X", format: degrees },
  { key: "ry", label: "Tilt Y", format: degrees },
  { key: "rz", label: "Roll", format: degrees },
  { key: "zoom", label: "Zoom", format: times },
] as const;

function Section({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-4 border-b px-4 py-4 last:border-b-0"
    >
      <div className="flex min-h-6 items-center justify-between gap-2">
        <h3 className="m-0 font-medium text-foreground text-sm" id={id}>
          {title}
        </h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

function TextField({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <label className="text-muted-foreground text-xs" htmlFor={id}>
        {label}
      </label>
      <Input
        autoComplete="off"
        id={id}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        size="sm"
        spellCheck={false}
        value={value}
      />
    </div>
  );
}

/**
 * The Customize drawer: Layout (format, padding, what shows on the card),
 * Text (title, subtitle, footnote) and View (camera presets, tilt / roll /
 * zoom sliders and the zoom focus minimap). Every change writes the URL and
 * previews live on the card.
 */
export function SnapEditorDrawer({
  open,
  onOpenChange,
  side,
  settings,
  setSettings,
  pose,
  theme,
  dataset,
  seriesCount,
  cardAspect,
  onLiveChange,
  onReplay,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side: SnapDrawerSide;
  settings: SnapSettings;
  setSettings: SetSnapSettings;
  /** The pose the card shows now (preset or custom). */
  pose: SnapPose;
  theme: SnapTheme;
  dataset: SnapDataset | null;
  seriesCount: number;
  /** Card (inside the padding) width / height, for the minimap. */
  cardAspect: number;
  /** A view slider or the focus dot is being dragged. */
  onLiveChange: (live: boolean) => void;
  onReplay: () => void;
}) {
  // A drag that ends outside the slider still ends the live phase.
  useEffect(() => {
    const done = () => onLiveChange(false);
    window.addEventListener("pointerup", done);
    window.addEventListener("pointercancel", done);
    return () => {
      window.removeEventListener("pointerup", done);
      window.removeEventListener("pointercancel", done);
    };
  }, [onLiveChange]);

  const custom = settings.view === "custom";
  const isFlat = settings.view === "flat";
  const viewLabel =
    settings.view === "custom"
      ? "Custom"
      : SNAP_VIEW_POSES[settings.view].label;

  /** Any slider or focus move turns the view custom, from the shown pose. */
  const setPose = (patch: Partial<SnapPose>) =>
    setSettings({
      view: "custom",
      ...normalizeSnapPose({ ...pose, ...patch }),
    });
  /** A preset carries its own pose; the custom params drop out of the URL. */
  const setPreset = (view: SnapViewPreset) =>
    setSettings({ view, ...SNAP_FLAT_POSE });

  return (
    <SnapDrawer
      actions={
        <Button
          className="h-8 gap-1.5 px-2 text-muted-foreground hover:text-foreground"
          onClick={onReplay}
          size="sm"
          type="button"
          variant="ghost"
        >
          <Icon className="size-4" name="IconArrowRotateClockwise" />
          <span className="text-xs">Replay</span>
        </Button>
      }
      onOpenChange={onOpenChange}
      open={open}
      side={side}
      title="Customize"
    >
      <DrawerPanel className="p-0" scrollFade>
        <Section title="Layout">
          <SegmentedField
            control={{
              type: "segmented",
              key: "format",
              label: "Format",
              options: FORMAT_OPTIONS,
            }}
            onChange={(value) => setSettings({ format: value as SnapFormat })}
            value={settings.format}
          />
          <SegmentedField
            control={{
              type: "segmented",
              key: "pad",
              label: "Padding",
              options: PADDING_OPTIONS,
            }}
            onChange={(value) =>
              setSettings({
                pad: Number(value) as (typeof SNAP_PADDINGS)[number],
              })
            }
            value={String(settings.pad)}
          />
          <div className="grid grid-cols-2 gap-x-6 gap-y-2">
            <ToggleField
              checked={settings.bg}
              label="Background"
              onChange={(bg) => setSettings({ bg })}
            />
            <ToggleField
              checked={settings.logo && Boolean(theme.logo)}
              disabled={!theme.logo}
              label="Brand logo"
              onChange={(logo) => setSettings({ logo })}
            />
            <ToggleField
              checked={settings.legend}
              label="Legend"
              onChange={(legend) => setSettings({ legend })}
            />
            <ToggleField
              checked={settings.mark}
              label="Watermark"
              onChange={(mark) => setSettings({ mark })}
            />
            <ToggleField
              checked={settings.axis}
              label="Y axis"
              onChange={(axis) => setSettings({ axis })}
            />
            <ToggleField
              checked={settings.grid}
              label="Grid"
              onChange={(grid) => setSettings({ grid })}
            />
            <ToggleField
              checked={settings.stacked}
              disabled={settings.chart === "line" || seriesCount < 2}
              label="Stacked"
              onChange={(stacked) => setSettings({ stacked })}
            />
            <ToggleField
              checked={settings.stat}
              label="Headline"
              onChange={(stat) => setSettings({ stat })}
            />
          </div>
        </Section>

        <Section title="Text">
          <TextField
            label="Title"
            onChange={(title) => setSettings({ title })}
            placeholder="Empty hides it"
            value={settings.title}
          />
          <TextField
            label="Subtitle"
            onChange={(sub) => setSettings({ sub })}
            placeholder="Empty hides it"
            value={settings.sub}
          />
          <TextField
            label="Footnote"
            onChange={(note) => setSettings({ note })}
            placeholder="Source, date range…"
            value={settings.note}
          />
        </Section>

        <Section
          aside={
            <div className="flex items-center gap-1">
              <span className="text-muted-foreground text-xs">{viewLabel}</span>
              {isFlat ? null : (
                <Button
                  className="-me-1.5 h-6 px-1.5 text-xs"
                  onClick={() => setPreset("flat")}
                  size="xs"
                  type="button"
                  variant="ghost"
                >
                  Reset
                </Button>
              )}
            </div>
          }
          title="View"
        >
          <SegmentedField
            control={{
              type: "segmented",
              key: "view",
              label: "Preset",
              options: PRESET_OPTIONS,
            }}
            onChange={(value) => setPreset(value as SnapViewPreset)}
            value={custom ? "" : settings.view}
          />
          {POSE_SLIDERS.map((slider) => (
            <div
              data-base-ui-swipe-ignore=""
              key={slider.key}
              onPointerDownCapture={() => onLiveChange(true)}
            >
              <SliderField
                control={{
                  type: "slider",
                  key: slider.key,
                  label: slider.label,
                  ...SNAP_POSE_LIMITS[slider.key],
                  format: slider.format,
                }}
                onChange={(value) =>
                  setPose({ [slider.key]: value } as Partial<SnapPose>)
                }
                value={pose[slider.key]}
              />
            </div>
          ))}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground text-xs">Zoom focus</span>
              <span className="font-mono text-foreground text-xs tabular-nums">
                {Math.round(pose.fx * 100)}, {Math.round(pose.fy * 100)}
              </span>
            </div>
            <SnapZoomMinimap
              aspect={cardAspect}
              dataset={dataset}
              disabled={pose.zoom <= 1}
              onFocusChange={(focus) => setPose(focus)}
              onLiveChange={onLiveChange}
              pose={pose}
            />
            <p className="text-muted-foreground/80 text-xs leading-4">
              {pose.zoom <= 1
                ? "Zoom in to pick what the close-up frames."
                : "Drag the dot to move the close-up. Arrow keys nudge it."}
            </p>
          </div>
        </Section>
      </DrawerPanel>
    </SnapDrawer>
  );
}
