"use client";

import { Icon, type IconName } from "@bklitui/icons";
import type { ReactNode } from "react";
import { SnapLogo } from "@/components/snap/snap-logo";
import { useModKey } from "@/components/snap/snap-shortcut-hints";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Menu,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuPopup,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuTrigger,
} from "@/components/ui/menu";
import { Popover, PopoverPopup, PopoverTrigger } from "@/components/ui/popover";
import {
  RadioGroupPrimitive,
  RadioPrimitive,
} from "@/components/ui/radio-group";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipPopup,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { SNAP_PIXEL_RATIO } from "@/lib/snap/export";
import {
  SNAP_VIEW_POSES,
  SNAP_VIEWS,
  type SnapView,
} from "@/lib/snap/perspective";
import { getSnapTheme, SNAP_THEMES, type SnapTheme } from "@/lib/snap/themes";
import {
  type SetSnapSettings,
  SNAP_CHART_TYPES,
  SNAP_FORMATS,
  SNAP_PADDINGS,
  type SnapChartType,
  type SnapFormat,
  type SnapSettings,
} from "@/lib/snap/url-state";
import { cn } from "@/lib/utils";

/** Same pill as Studio's floating menu bar (`editor-menu-bar.tsx`). */
const MENU_BAR_CLASS =
  "relative flex max-w-full flex-wrap items-center justify-center gap-0.5 rounded-xl border bg-popover/90 not-dark:bg-clip-padding p-1 text-popover-foreground shadow-[0_8px_24px_-6px_rgb(0_0_0/0.08),0_2px_6px_-2px_rgb(0_0_0/0.05)] backdrop-blur-md before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-xl)-1px)] before:shadow-[0_1px_--theme(--color-black/4%)] dark:shadow-[0_4px_12px_-6px_rgb(0_0_0/0.3)] dark:before:shadow-[0_-1px_--theme(--color-white/6%)]";
const ICON_BUTTON = "size-8 rounded-lg sm:size-8 [&_svg]:size-4";
const TEXT_BUTTON =
  "h-8 gap-1.5 rounded-lg px-2 text-muted-foreground hover:text-foreground sm:h-8";
const MONO = "font-mono text-[11px] tabular-nums";

function Divider() {
  return (
    <div
      aria-hidden
      className="mx-1 hidden h-4 w-px shrink-0 bg-border sm:block"
      role="presentation"
    />
  );
}

function BarTooltip({
  label,
  children,
}: {
  label: string;
  children: React.ReactElement;
}) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipPopup side="top">{label}</TooltipPopup>
    </Tooltip>
  );
}

function Swatch({ colors }: { colors: readonly [string, string, string] }) {
  return (
    <span
      aria-hidden
      className="relative inline-flex size-4 shrink-0 items-center justify-center overflow-hidden rounded-[5px] ring-1 ring-white/15"
      style={{ background: colors[0] }}
    >
      <span
        className="size-2.5 rounded-[3px]"
        style={{ background: colors[1] }}
      />
      <span
        className="absolute right-[3px] bottom-[3px] h-0.5 w-1.5 rounded-full"
        style={{ background: colors[2] }}
      />
    </span>
  );
}

function Label({
  children,
  value,
}: {
  children: ReactNode;
  value?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="font-medium text-muted-foreground text-xs">
        {children}
      </span>
      {value === undefined ? null : (
        <span className={cn(MONO, "text-foreground")}>{value}</span>
      )}
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onCheckedChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between",
        disabled && "opacity-50"
      )}
    >
      <Label>{label}</Label>
      <Switch
        aria-label={label}
        checked={checked}
        className="[--thumb-size:--spacing(4)]"
        disabled={disabled}
        onCheckedChange={onCheckedChange}
      />
    </div>
  );
}

const THEME_GROUPS = [
  { id: "brand", label: "Brands" },
  { id: "style", label: "Styles" },
] as const;

/** Brand themes show their mark; style themes a colour swatch. */
function ThemeIcon({ theme }: { theme: SnapTheme }) {
  if (!theme.logo) {
    return <Swatch colors={theme.swatch} />;
  }
  return (
    <span
      aria-hidden
      className="inline-flex size-4 shrink-0 items-center justify-center"
    >
      <SnapLogo
        font={theme.fonts.title}
        logo={theme.logo}
        size={theme.logo.text ? 9 : 12}
        style={{ color: theme.logo.color ?? "currentColor" }}
      />
    </span>
  );
}

const CHART_TYPES: Record<SnapChartType, { label: string; icon: IconName }> = {
  line: { label: "Line", icon: "IconTradingViewLine" },
  area: { label: "Area", icon: "IconTrending5" },
  bar: { label: "Bar", icon: "IconChart5" },
};

export function SnapMenuBar({
  settings,
  setSettings,
  seriesCount,
  dataOpen,
  onDataOpenChange,
  onCopyImage,
  onCopyLink,
  longLink,
  onDownloadPng,
  onDownloadSvg,
  onReplay,
}: {
  settings: SnapSettings;
  setSettings: SetSnapSettings;
  seriesCount: number;
  dataOpen: boolean;
  onDataOpenChange: (open: boolean) => void;
  onCopyImage: () => void;
  onCopyLink: () => void;
  longLink: boolean;
  onDownloadPng: () => void;
  onDownloadSvg: () => void;
  onReplay: () => void;
}) {
  const mod = useModKey();
  const theme = getSnapTheme(settings.theme);
  const chartType = CHART_TYPES[settings.chart];
  const format = SNAP_FORMATS[settings.format];
  const pngSize = `${format.width * SNAP_PIXEL_RATIO}×${format.height * SNAP_PIXEL_RATIO}`;

  return (
    <TooltipProvider delay={300}>
      <div className={MENU_BAR_CLASS} data-snap-menu-bar="">
        {/* Theme */}
        <Menu>
          <MenuTrigger
            render={
              <Button
                aria-label={`Theme: ${theme.name}`}
                className={cn(TEXT_BUTTON, "text-foreground")}
                size="sm"
                type="button"
                variant="ghost"
              />
            }
          >
            <ThemeIcon theme={theme} />
            <span className="text-xs">{theme.name}</span>
            <Icon className="size-4 opacity-60" name="IconChevronDownSmall" />
          </MenuTrigger>
          <MenuPopup align="start" className="dark min-w-52" side="top">
            <MenuRadioGroup
              onValueChange={(value) => setSettings({ theme: String(value) })}
              value={settings.theme}
            >
              {THEME_GROUPS.map((group, g) => (
                <MenuGroup key={group.id}>
                  {g > 0 ? <MenuSeparator /> : null}
                  <MenuGroupLabel>{group.label}</MenuGroupLabel>
                  {SNAP_THEMES.filter((item) => item.group === group.id).map(
                    (item) => (
                      <MenuRadioItem key={item.id} value={item.id}>
                        <span className="flex items-center gap-2.5">
                          <ThemeIcon theme={item} />
                          {item.name}
                        </span>
                      </MenuRadioItem>
                    )
                  )}
                </MenuGroup>
              ))}
            </MenuRadioGroup>
          </MenuPopup>
        </Menu>

        <Divider />

        {/* Chart type */}
        <Menu>
          <MenuTrigger
            render={
              <Button
                aria-label={`Chart type: ${chartType.label}`}
                className={cn(TEXT_BUTTON, "text-foreground")}
                size="sm"
                type="button"
                variant="ghost"
              />
            }
          >
            <Icon className="size-4" name={chartType.icon} />
            <span className="text-xs">{chartType.label}</span>
            <Icon className="size-4 opacity-60" name="IconChevronDownSmall" />
          </MenuTrigger>
          <MenuPopup align="center" className="dark min-w-40" side="top">
            <MenuGroup>
              <MenuGroupLabel>Chart</MenuGroupLabel>
              <MenuRadioGroup
                onValueChange={(value) =>
                  setSettings({ chart: value as SnapChartType })
                }
                value={settings.chart}
              >
                {SNAP_CHART_TYPES.map((type) => (
                  <MenuRadioItem key={type} value={type}>
                    <span className="flex items-center gap-2.5">
                      <Icon
                        className="size-4 text-muted-foreground"
                        name={CHART_TYPES[type].icon}
                      />
                      {CHART_TYPES[type].label}
                    </span>
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </MenuGroup>
          </MenuPopup>
        </Menu>

        <Divider />

        {/* Format */}
        <Menu>
          <MenuTrigger
            render={
              <Button
                aria-label={`Format: ${format.label} ${format.ratio}`}
                className={cn(TEXT_BUTTON, MONO)}
                size="sm"
                type="button"
                variant="ghost"
              />
            }
          >
            {format.ratio}
            <Icon className="size-4 opacity-60" name="IconChevronDownSmall" />
          </MenuTrigger>
          <MenuPopup align="center" className="dark min-w-56" side="top">
            <MenuGroup>
              <MenuGroupLabel>Format</MenuGroupLabel>
              <MenuRadioGroup
                onValueChange={(value) =>
                  setSettings({ format: value as SnapFormat })
                }
                value={settings.format}
              >
                {(Object.keys(SNAP_FORMATS) as SnapFormat[]).map((key) => {
                  const item = SNAP_FORMATS[key];
                  return (
                    <MenuRadioItem key={key} value={key}>
                      <span className="flex w-full items-center justify-between gap-4">
                        <span>
                          {item.label} {item.ratio}
                        </span>
                        <span className={cn(MONO, "text-muted-foreground")}>
                          {item.width * SNAP_PIXEL_RATIO}×
                          {item.height * SNAP_PIXEL_RATIO}
                        </span>
                      </span>
                    </MenuRadioItem>
                  );
                })}
              </MenuRadioGroup>
            </MenuGroup>
          </MenuPopup>
        </Menu>

        {/* Camera preset */}
        <Menu>
          <BarTooltip label="View">
            <MenuTrigger
              render={
                <Button
                  aria-label={`View: ${SNAP_VIEW_POSES[settings.view].label}`}
                  className={cn(
                    ICON_BUTTON,
                    settings.view !== "flat" && "text-foreground"
                  )}
                  size="icon"
                  type="button"
                  variant="ghost"
                />
              }
            >
              <Icon name="IconLayersTwo" />
            </MenuTrigger>
          </BarTooltip>
          <MenuPopup align="center" className="dark min-w-44" side="top">
            <MenuGroup>
              <MenuGroupLabel>View</MenuGroupLabel>
              <MenuRadioGroup
                onValueChange={(value) =>
                  setSettings({ view: value as SnapView })
                }
                value={settings.view}
              >
                {SNAP_VIEWS.map((view) => (
                  <MenuRadioItem key={view} value={view}>
                    {SNAP_VIEW_POSES[view].label}
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </MenuGroup>
          </MenuPopup>
        </Menu>

        {/* Canvas + chart options */}
        <Popover>
          <BarTooltip label="Layout">
            <PopoverTrigger
              render={
                <Button
                  aria-label="Layout"
                  className={ICON_BUTTON}
                  size="icon"
                  type="button"
                  variant="ghost"
                />
              }
            >
              <Icon name="IconSettingsSliderHor" />
            </PopoverTrigger>
          </BarTooltip>
          <PopoverPopup align="center" className="dark w-72" side="top">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label>Padding</Label>
                <SegmentedControl
                  aria-label="Padding"
                  className="w-full"
                  render={
                    <RadioGroupPrimitive
                      onValueChange={(value) =>
                        setSettings({
                          pad: Number(value) as (typeof SNAP_PADDINGS)[number],
                        })
                      }
                      value={String(settings.pad)}
                    />
                  }
                  size="sm"
                >
                  {SNAP_PADDINGS.map((value) => (
                    <SegmentedControlItem
                      className={cn("flex-1", MONO)}
                      key={value}
                      render={<RadioPrimitive.Root value={String(value)} />}
                    >
                      {value}
                    </SegmentedControlItem>
                  ))}
                </SegmentedControl>
              </div>
              <ToggleRow
                checked={settings.bg}
                label="Background"
                onCheckedChange={(bg) => setSettings({ bg })}
              />
              <ToggleRow
                checked={settings.legend}
                label="Legend"
                onCheckedChange={(legend) => setSettings({ legend })}
              />
              <ToggleRow
                checked={settings.grid}
                label="Grid"
                onCheckedChange={(grid) => setSettings({ grid })}
              />
              <ToggleRow
                checked={settings.axis}
                label="Y axis"
                onCheckedChange={(axis) => setSettings({ axis })}
              />
              <ToggleRow
                checked={settings.stacked}
                disabled={settings.chart === "line" || seriesCount < 2}
                label="Stacked"
                onCheckedChange={(stacked) => setSettings({ stacked })}
              />
              <ToggleRow
                checked={settings.mark}
                label="Watermark"
                onCheckedChange={(mark) => setSettings({ mark })}
              />
              <ToggleRow
                checked={settings.logo}
                disabled={!theme.logo}
                label="Brand logo"
                onCheckedChange={(logo) => setSettings({ logo })}
              />
              <ToggleRow
                checked={settings.stat}
                label="Headline number"
                onCheckedChange={(stat) => setSettings({ stat })}
              />
            </div>
          </PopoverPopup>
        </Popover>

        {/* Copy text */}
        <Popover>
          <BarTooltip label="Text">
            <PopoverTrigger
              render={
                <Button
                  aria-label="Text"
                  className={ICON_BUTTON}
                  size="icon"
                  type="button"
                  variant="ghost"
                />
              }
            >
              <Icon name="IconTextIndicator" />
            </PopoverTrigger>
          </BarTooltip>
          <PopoverPopup align="center" className="dark w-80" side="top">
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <Label>Title</Label>
                <Input
                  onChange={(event) =>
                    setSettings({ title: event.target.value })
                  }
                  placeholder="Empty hides it"
                  size="sm"
                  value={settings.title}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Subtitle</Label>
                <Input
                  onChange={(event) => setSettings({ sub: event.target.value })}
                  placeholder="Empty hides it"
                  size="sm"
                  value={settings.sub}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Footnote</Label>
                <Input
                  onChange={(event) =>
                    setSettings({ note: event.target.value })
                  }
                  placeholder="Source, date range…"
                  size="sm"
                  value={settings.note}
                />
              </div>
            </div>
          </PopoverPopup>
        </Popover>

        <BarTooltip label="Edit data">
          <Button
            aria-expanded={dataOpen}
            aria-label="Edit data"
            aria-pressed={dataOpen}
            className={cn(ICON_BUTTON, dataOpen && "bg-accent text-foreground")}
            onClick={() => onDataOpenChange(!dataOpen)}
            size="icon"
            type="button"
            variant="ghost"
          >
            <Icon name="IconCode" />
          </Button>
        </BarTooltip>

        <BarTooltip label="Replay animation">
          <Button
            aria-label="Replay animation"
            className={ICON_BUTTON}
            onClick={onReplay}
            size="icon"
            type="button"
            variant="ghost"
          >
            <Icon name="IconArrowRotateClockwise" />
          </Button>
        </BarTooltip>

        <Divider />

        <BarTooltip
          label={
            longLink ? "Copy link (long: some apps may cut it)" : "Copy link"
          }
        >
          <Button
            aria-label="Copy link"
            className={ICON_BUTTON}
            onClick={onCopyLink}
            size="icon"
            type="button"
            variant="ghost"
          >
            <Icon name="IconShareOs" />
          </Button>
        </BarTooltip>

        <Menu>
          <BarTooltip label="Export">
            <MenuTrigger
              render={
                <Button
                  aria-label="Export"
                  className={cn(
                    ICON_BUTTON,
                    "bg-foreground/90 text-background hover:bg-foreground hover:text-background data-[popup-open]:bg-foreground"
                  )}
                  size="icon"
                  type="button"
                  variant="ghost"
                />
              }
            >
              <Icon className="size-4" name="IconShareArrowDown" />
            </MenuTrigger>
          </BarTooltip>
          <MenuPopup align="end" className="dark min-w-52" side="top">
            <MenuItem onClick={onDownloadPng}>
              <span className="flex w-full items-center justify-between gap-4">
                <span>Download PNG</span>
                <span className={cn(MONO, "text-muted-foreground")}>
                  {pngSize}
                </span>
              </span>
              <MenuShortcut>{mod}S</MenuShortcut>
            </MenuItem>
            <MenuItem onClick={onDownloadSvg}>Download SVG</MenuItem>
            <MenuSeparator />
            <MenuItem onClick={onCopyImage}>
              Copy image
              <MenuShortcut>{mod}C</MenuShortcut>
            </MenuItem>
            <MenuItem onClick={onCopyLink}>Copy link</MenuItem>
          </MenuPopup>
        </Menu>
      </div>
    </TooltipProvider>
  );
}
