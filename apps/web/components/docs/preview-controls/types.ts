/** A value a preview control can hold. */
export type PreviewValue = string | number | boolean;

/** Current values of every control, keyed by `control.key`. */
export type PreviewValues = Record<string, PreviewValue>;

interface PreviewControlBase {
  /** Key in the values object. */
  key: string;
  label: string;
  /** Greyed out and not interactive (e.g. a radius while hover is off). */
  disabled?: boolean;
}

export interface PreviewSelectControl extends PreviewControlBase {
  type: "select";
  options: readonly { value: string; label: string }[];
}

export interface PreviewSliderControl extends PreviewControlBase {
  type: "slider";
  min: number;
  max: number;
  step: number;
  /** Readout next to the label. Default: the number, with as many decimals as `step`. */
  format?: (value: number) => string;
}

export interface PreviewToggleControl extends PreviewControlBase {
  type: "toggle";
}

/** A row of swatches; each option shows one or more colours. */
export interface PreviewColorControl extends PreviewControlBase {
  type: "color";
  options: readonly {
    value: string;
    label: string;
    colors: readonly string[];
  }[];
}

export type PreviewControl =
  | PreviewSelectControl
  | PreviewSliderControl
  | PreviewToggleControl
  | PreviewColorControl;
