/** A value a Customize control can hold. */
export type CustomizeValue = string | number | boolean;

/** Current values of every control, keyed by `control.key`. */
export type CustomizeValues = Record<string, CustomizeValue>;

/**
 * Condition on another control's value. All fields that are set must match.
 * Plain data, so Studio-derived controls can cross the server boundary.
 */
export interface CustomizeRule {
  key: string;
  equals?: CustomizeValue | readonly CustomizeValue[];
  not?: CustomizeValue | readonly CustomizeValue[];
  /** Value must be truthy (`true`) or falsy (`false`). */
  truthy?: boolean;
}

interface CustomizeControlBase {
  /** Key in the values object. */
  key: string;
  label: string;
  /** Greyed out and not interactive (e.g. a radius while hover is off). */
  disabled?: boolean;
  /** Shown only while every rule matches. */
  visibleWhen?: readonly CustomizeRule[];
  /** Greyed out while every rule matches. */
  disabledWhen?: readonly CustomizeRule[];
}

export interface CustomizeSelectControl extends CustomizeControlBase {
  type: "select";
  options: readonly { value: string; label: string }[];
}

/** A few mutually exclusive options shown inline (2–4 short labels). */
export interface CustomizeSegmentedControl extends CustomizeControlBase {
  type: "segmented";
  options: readonly { value: string; label: string }[];
}

export interface CustomizeSliderControl extends CustomizeControlBase {
  type: "slider";
  min: number;
  max: number;
  step: number;
  /** Readout next to the label. Default: `decimals` + `suffix`. */
  format?: (value: number) => string;
  /** Decimals in the readout. Default: as many as `step` has. */
  decimals?: number;
  /** Appended to the readout, e.g. `px`, `%`, `×`. */
  suffix?: string;
}

export interface CustomizeToggleControl extends CustomizeControlBase {
  type: "toggle";
}

/** A row of swatches; each option shows one or more colours. */
export interface CustomizeColorControl extends CustomizeControlBase {
  type: "color";
  options: readonly {
    value: string;
    label: string;
    colors: readonly string[];
  }[];
}

export type CustomizeControl =
  | CustomizeSelectControl
  | CustomizeSegmentedControl
  | CustomizeSliderControl
  | CustomizeToggleControl
  | CustomizeColorControl;

// Older names, used by demos built on the shader-reveal panel.
export type PreviewValue = CustomizeValue;
export type PreviewValues = CustomizeValues;
export type PreviewSelectControl = CustomizeSelectControl;
export type PreviewSegmentedControl = CustomizeSegmentedControl;
export type PreviewSliderControl = CustomizeSliderControl;
export type PreviewToggleControl = CustomizeToggleControl;
export type PreviewColorControl = CustomizeColorControl;
export type PreviewControl = CustomizeControl;
