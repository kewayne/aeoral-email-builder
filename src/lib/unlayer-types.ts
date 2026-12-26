export interface DisplayCondition {
  type?: string;
  label?: string;
  description?: string;
  before?: string;
  after?: string;
}

export interface UnlayerContentValues {
  containerPadding?: string;
  _meta?: {
    htmlID?: string;
    htmlClassNames?: string;
  };
  selectable?: boolean;
  draggable?: boolean;
  duplicatable?: boolean;
  deletable?: boolean;
  hideable?: boolean;
  displayCondition?: DisplayCondition | null;
  // Common text / heading
  text?: string;
  headingType?: 'h1' | 'h2' | 'h3' | 'h4';
  fontSize?: string;
  fontWeight?: number | string;
  color?: string;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  lineHeight?: string;
  fontFamily?: { label?: string; value?: string };
  // Image
  src?: {
    url?: string;
    width?: number;
    height?: number;
  };
  altText?: string;
  fullWidth?: boolean;
  action?: {
    name?: string;
    values?: {
      href?: string;
      target?: string;
    };
  };
  // Button
  href?: {
    name?: string;
    values?: {
      href?: string;
      target?: string;
    };
  };
  buttonColors?: {
    color?: string;
    backgroundColor?: string;
    hoverColor?: string;
    hoverBackgroundColor?: string;
  };
  size?: {
    autoWidth?: boolean;
    width?: string;
  };
  padding?: string;
  border?: Record<string, string>;
  borderRadius?: string;
  // Divider
  width?: string;
  borderTopWidth?: string;
  borderTopStyle?: string;
  borderTopColor?: string;
  // Spacer
  height?: string;
  // HTML
  html?: string;
  // Social
  icons?: {
    iconType?: string;
    icons?: Array<{ name?: string; url?: string }>;
  };
  // Menu
  menu?: {
    items?: Array<{
      key?: string;
      text?: string;
      link?: { name?: string; values?: { href?: string; target?: string } };
    }>;
  };
  separator?: string;
  // Video
  video?: {
    url?: string;
    thumbnailUrl?: string;
  };
  // Timer
  endTime?: string;
  // Custom blocks
  [key: string]: unknown;
}

export interface UnlayerContent {
  id?: string;
  type: string;
  values: UnlayerContentValues;
}

export interface UnlayerColumn {
  id?: string;
  contents: UnlayerContent[];
  values?: {
    backgroundColor?: string;
    padding?: string;
    border?: Record<string, string>;
    borderRadius?: string;
    [key: string]: unknown;
  };
}

export interface UnlayerRow {
  id?: string;
  cells: number[];
  columns: UnlayerColumn[];
  values?: {
    displayCondition?: DisplayCondition | null;
    columns?: boolean;
    backgroundColor?: string;
    columnsBackgroundColor?: string;
    padding?: string;
    backgroundImage?: {
      url?: string;
      fullWidth?: boolean;
      repeat?: string;
      size?: string;
      position?: string;
    };
    [key: string]: unknown;
  };
}

export interface UnlayerBodyValues {
  textColor?: string;
  backgroundColor?: string;
  backgroundImage?: {
    url?: string;
    fullWidth?: boolean;
    repeat?: string;
    size?: string;
    position?: string;
  };
  contentWidth?: string;
  contentAlign?: 'left' | 'center' | 'right';
  fontFamily?: {
    label?: string;
    value?: string;
  };
  linkStyle?: {
    body?: boolean;
    linkColor?: string;
    linkHoverColor?: string;
    linkUnderline?: boolean;
    linkHoverUnderline?: boolean;
  };
  preheaderText?: string;
  [key: string]: unknown;
}

export interface UnlayerDesign {
  counters?: Record<string, number>;
  body: {
    id?: string;
    rows: UnlayerRow[];
    headers?: UnlayerRow[];
    footers?: UnlayerRow[];
    values: UnlayerBodyValues;
  };
  schemaVersion?: number;
}

export interface MergeTagDefinition {
  name: string;
  value: string;
  sample?: string;
}

export interface CustomToolDefinition {
  name: string;
  label: string;
  icon?: string;
  htmlTemplate?: string;
  defaultValues?: Record<string, unknown>;
}
