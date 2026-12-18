"use client";

import { Icon, type IconName } from "@bklitui/icons";
import { SnapLogo } from "@/components/snap/snap-logo";
import { useModKey } from "@/components/snap/snap-shortcut-hints";
import { Button } from "@/components/ui/button";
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
import {
  Tooltip,
  TooltipPopup,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { SNAP_PIXEL_RATIO } from "@/lib/snap/export";
import { getSnapTheme, SNAP_THEMES, type SnapTheme } from "@/lib/snap/themes";
import {
  type SetSnapSettings,
  SNAP_CHART_TYPES,
  SNAP_FORMATS,
  type SnapChartType,
  type SnapSettings,
} from "@/lib/snap/url-state";
import { cn } from "@/lib/utils";

/** Same pill as Studio's floating menu bar (`editor-menu-bar.tsx`). */
const MENU_BAR_CLASS =
  "relative flex max-w-full flex-nowrap items-center justify-center gap-0.5 rounded-xl border bg-popover/90 not-dark:bg-clip-padding p-1 text-popover-foreground shadow-[0_8px_24px_-6px_rgb(0_0_0/0.08),0_2px_6px_-2px_rgb(0_0_0/0.05)] backdrop-blur-md before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-xl)-1px)] before:shadow-[0_1px_--theme(--color-black/4%)] dark:shadow-[0_4px_12px_-6px_rgb(0_0_0/0.3)] dark:before:shadow-[0_-1px_--theme(--color-white/6%)]";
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

export type SnapPanel = "editor" | "data";

const PANELS: Record<
  SnapPanel,
  { label: string; icon: IconName; shortcut: string }
> = {
  editor: { label: "Editor", icon: "IconSettingsSliderHor", shortcut: "E" },
  data: { label: "Data", icon: "IconTable", shortcut: "D" },
};

/**
 * The floating bar: the two choices made most (theme, chart type), the two
 * drawers (Editor = Customize, Data) and the exports. Everything else lives
 * in the Editor drawer.
 */
export function SnapMenuBar({
  settings,
  setSettings,
  panel,
  onPanelChange,
  onCopyImage,
  onCopyLink,
  longLink,
  onDownloadPng,
  onDownloadSvg,
}: {
  settings: SnapSettings;
  setSettings: SetSnapSettings;
  /** The open drawer, if any. */
  panel: SnapPanel | null;
  onPanelChange: (panel: SnapPanel | null) => void;
  onCopyImage: () => void;
  onCopyLink: () => void;
  longLink: boolean;
  onDownloadPng: () => void;
  onDownloadSvg: () => void;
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
            <span className="hidden text-xs sm:inline">{theme.name}</span>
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
            <span className="hidden text-xs sm:inline">{chartType.label}</span>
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

        {(Object.keys(PANELS) as SnapPanel[]).map((key) => {
          const item = PANELS[key];
          const active = panel === key;
          return (
            <BarTooltip key={key} label={`${item.label} (${item.shortcut})`}>
              <Button
                aria-expanded={active}
                className={cn(
                  TEXT_BUTTON,
                  active && "bg-accent text-foreground"
                )}
                onClick={() => onPanelChange(active ? null : key)}
                size="sm"
                type="button"
                variant="ghost"
              >
                <Icon className="size-4" name={item.icon} />
                <span className="text-xs">{item.label}</span>
              </Button>
            </BarTooltip>
          );
        })}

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
