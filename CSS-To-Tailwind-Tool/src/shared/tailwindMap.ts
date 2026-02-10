import type { CSSToTailwindMapper } from './types';

/**
 * Tailwind spacing scale (in px)
 * Matches Tailwind's default spacing scale
 */
const SPACING_SCALE: Record<string, string> = {
  '0px': '0',
  '1px': 'px',
  '2px': '0.5',
  '4px': '1',
  '6px': '1.5',
  '8px': '2',
  '10px': '2.5',
  '12px': '3',
  '14px': '3.5',
  '16px': '4',
  '20px': '5',
  '24px': '6',
  '28px': '7',
  '32px': '8',
  '36px': '9',
  '40px': '10',
  '44px': '11',
  '48px': '12',
  '56px': '14',
  '64px': '16',
  '80px': '20',
  '96px': '24',
  '112px': '28',
  '128px': '32',
  '144px': '36',
  '160px': '40',
  '176px': '44',
  '192px': '48',
  '208px': '52',
  '224px': '56',
  '240px': '60',
  '256px': '64',
  '288px': '72',
  '320px': '80',
  '384px': '96',
};

/**
 * Convert a spacing value to Tailwind scale
 */
function convertSpacingValue(value: string): string | null {
  const normalized = value.trim();
  
  // Direct mapping
  if (SPACING_SCALE[normalized]) {
    return SPACING_SCALE[normalized];
  }
  
  // Handle rem values (1rem = 16px)
  if (normalized.endsWith('rem')) {
    const remValue = parseFloat(normalized);
    const pxValue = `${remValue * 16}px`;
    return SPACING_SCALE[pxValue] || null;
  }
  
  // Handle em values (assuming 1em = 16px, but this is context-dependent)
  // We only convert if it matches a known value
  if (normalized.endsWith('em')) {
    const emValue = parseFloat(normalized);
    const pxValue = `${emValue * 16}px`;
    return SPACING_SCALE[pxValue] || null;
  }
  
  return null;
}

/**
 * Display property mappings
 */
const displayMapper: CSSToTailwindMapper = (value: string) => {
  const map: Record<string, string> = {
    'block': 'block',
    'inline-block': 'inline-block',
    'inline': 'inline',
    'flex': 'flex',
    'inline-flex': 'inline-flex',
    'grid': 'grid',
    'inline-grid': 'inline-grid',
    'hidden': 'hidden',
    'none': 'hidden',
  };
  return map[value] ? [map[value]] : null;
};

/**
 * Flexbox justify-content mappings
 */
const justifyContentMapper: CSSToTailwindMapper = (value: string) => {
  const map: Record<string, string> = {
    'flex-start': 'justify-start',
    'flex-end': 'justify-end',
    'center': 'justify-center',
    'space-between': 'justify-between',
    'space-around': 'justify-around',
    'space-evenly': 'justify-evenly',
  };
  return map[value] ? [map[value]] : null;
};

/**
 * Flexbox align-items mappings
 */
const alignItemsMapper: CSSToTailwindMapper = (value: string) => {
  const map: Record<string, string> = {
    'flex-start': 'items-start',
    'flex-end': 'items-end',
    'center': 'items-center',
    'baseline': 'items-baseline',
    'stretch': 'items-stretch',
  };
  return map[value] ? [map[value]] : null;
};

/**
 * Flex direction mappings
 */
const flexDirectionMapper: CSSToTailwindMapper = (value: string) => {
  const map: Record<string, string> = {
    'row': 'flex-row',
    'row-reverse': 'flex-row-reverse',
    'column': 'flex-col',
    'column-reverse': 'flex-col-reverse',
  };
  return map[value] ? [map[value]] : null;
};

/**
 * Flex wrap mappings
 */
const flexWrapMapper: CSSToTailwindMapper = (value: string) => {
  const map: Record<string, string> = {
    'wrap': 'flex-wrap',
    'wrap-reverse': 'flex-wrap-reverse',
    'nowrap': 'flex-nowrap',
  };
  return map[value] ? [map[value]] : null;
};

/**
 * Gap mappings
 */
const gapMapper: CSSToTailwindMapper = (value: string) => {
  const scale = convertSpacingValue(value);
  return scale ? [`gap-${scale}`] : null;
};

/**
 * Padding mapper - handles all padding properties
 */
const paddingMapper: CSSToTailwindMapper = (value: string) => {
  const values = value.trim().split(/\s+/);
  
  if (values.length === 1) {
    const scale = convertSpacingValue(values[0]);
    return scale ? [`p-${scale}`] : null;
  }
  
  if (values.length === 2) {
    const vertical = convertSpacingValue(values[0]);
    const horizontal = convertSpacingValue(values[1]);
    if (vertical && horizontal) {
      return [`py-${vertical}`, `px-${horizontal}`];
    }
  }
  
  if (values.length === 4) {
    const top = convertSpacingValue(values[0]);
    const right = convertSpacingValue(values[1]);
    const bottom = convertSpacingValue(values[2]);
    const left = convertSpacingValue(values[3]);
    
    if (top && right && bottom && left) {
      return [`pt-${top}`, `pr-${right}`, `pb-${bottom}`, `pl-${left}`];
    }
  }
  
  return null;
};

/**
 * Margin mapper
 */
const marginMapper: CSSToTailwindMapper = (value: string) => {
  const values = value.trim().split(/\s+/);
  
  if (values.length === 1) {
    if (value === 'auto') {
      return ['m-auto'];
    }
    const scale = convertSpacingValue(values[0]);
    return scale ? [`m-${scale}`] : null;
  }
  
  if (values.length === 2) {
    const vertical = convertSpacingValue(values[0]);
    const horizontal = values[1] === 'auto' ? 'auto' : convertSpacingValue(values[1]);
    if (vertical && horizontal) {
      return [`my-${vertical}`, `mx-${horizontal}`];
    }
  }
  
  if (values.length === 4) {
    const top = convertSpacingValue(values[0]);
    const right = values[1] === 'auto' ? 'auto' : convertSpacingValue(values[1]);
    const bottom = convertSpacingValue(values[2]);
    const left = values[3] === 'auto' ? 'auto' : convertSpacingValue(values[3]);
    
    if (top && right && bottom && left) {
      return [`mt-${top}`, `mr-${right}`, `mb-${bottom}`, `ml-${left}`];
    }
  }
  
  return null;
};

/**
 * Individual padding/margin direction mappers
 */
const paddingTopMapper: CSSToTailwindMapper = (value: string) => {
  const scale = convertSpacingValue(value);
  return scale ? [`pt-${scale}`] : null;
};

const paddingRightMapper: CSSToTailwindMapper = (value: string) => {
  const scale = convertSpacingValue(value);
  return scale ? [`pr-${scale}`] : null;
};

const paddingBottomMapper: CSSToTailwindMapper = (value: string) => {
  const scale = convertSpacingValue(value);
  return scale ? [`pb-${scale}`] : null;
};

const paddingLeftMapper: CSSToTailwindMapper = (value: string) => {
  const scale = convertSpacingValue(value);
  return scale ? [`pl-${scale}`] : null;
};

const marginTopMapper: CSSToTailwindMapper = (value: string) => {
  if (value === 'auto') return ['mt-auto'];
  const scale = convertSpacingValue(value);
  return scale ? [`mt-${scale}`] : null;
};

const marginRightMapper: CSSToTailwindMapper = (value: string) => {
  if (value === 'auto') return ['mr-auto'];
  const scale = convertSpacingValue(value);
  return scale ? [`mr-${scale}`] : null;
};

const marginBottomMapper: CSSToTailwindMapper = (value: string) => {
  if (value === 'auto') return ['mb-auto'];
  const scale = convertSpacingValue(value);
  return scale ? [`mb-${scale}`] : null;
};

const marginLeftMapper: CSSToTailwindMapper = (value: string) => {
  if (value === 'auto') return ['ml-auto'];
  const scale = convertSpacingValue(value);
  return scale ? [`ml-${scale}`] : null;
};

/**
 * Width mapper
 */
const widthMapper: CSSToTailwindMapper = (value: string) => {
  const percentMap: Record<string, string> = {
    '100%': 'w-full',
    '50%': 'w-1/2',
    '33.333333%': 'w-1/3',
    '66.666667%': 'w-2/3',
    '25%': 'w-1/4',
    '75%': 'w-3/4',
    '20%': 'w-1/5',
    '40%': 'w-2/5',
    '60%': 'w-3/5',
    '80%': 'w-4/5',
    'auto': 'w-auto',
  };
  
  if (percentMap[value]) {
    return [percentMap[value]];
  }
  
  const scale = convertSpacingValue(value);
  return scale ? [`w-${scale}`] : null;
};

/**
 * Height mapper
 */
const heightMapper: CSSToTailwindMapper = (value: string) => {
  const percentMap: Record<string, string> = {
    '100%': 'h-full',
    '50%': 'h-1/2',
    '33.333333%': 'h-1/3',
    '66.666667%': 'h-2/3',
    '25%': 'h-1/4',
    '75%': 'h-3/4',
    'auto': 'h-auto',
  };
  
  if (percentMap[value]) {
    return [percentMap[value]];
  }
  
  const scale = convertSpacingValue(value);
  return scale ? [`h-${scale}`] : null;
};

/**
 * Font size mapper
 */
const fontSizeMapper: CSSToTailwindMapper = (value: string) => {
  const map: Record<string, string> = {
    '12px': 'text-xs',
    '14px': 'text-sm',
    '16px': 'text-base',
    '18px': 'text-lg',
    '20px': 'text-xl',
    '24px': 'text-2xl',
    '30px': 'text-3xl',
    '36px': 'text-4xl',
    '48px': 'text-5xl',
    '60px': 'text-6xl',
    '72px': 'text-7xl',
    '96px': 'text-8xl',
    '128px': 'text-9xl',
  };
  return map[value] ? [map[value]] : null;
};

/**
 * Font weight mapper
 */
const fontWeightMapper: CSSToTailwindMapper = (value: string) => {
  const map: Record<string, string> = {
    '100': 'font-thin',
    '200': 'font-extralight',
    '300': 'font-light',
    '400': 'font-normal',
    'normal': 'font-normal',
    '500': 'font-medium',
    '600': 'font-semibold',
    '700': 'font-bold',
    'bold': 'font-bold',
    '800': 'font-extrabold',
    '900': 'font-black',
  };
  return map[value] ? [map[value]] : null;
};

/**
 * Text align mapper
 */
const textAlignMapper: CSSToTailwindMapper = (value: string) => {
  const map: Record<string, string> = {
    'left': 'text-left',
    'center': 'text-center',
    'right': 'text-right',
    'justify': 'text-justify',
  };
  return map[value] ? [map[value]] : null;
};

/**
 * Color mapper - handles hex, rgb, rgba, and named colors
 * NOTE: This only handles exact Tailwind color matches
 * Custom colors are NOT converted
 */
const colorMapper: CSSToTailwindMapper = (value: string) => {
  // For simplicity, we only convert common colors
  // A complete implementation would need a full color palette
  const commonColors: Record<string, string> = {
    '#000': 'text-black',
    '#000000': 'text-black',
    'black': 'text-black',
    '#fff': 'text-white',
    '#ffffff': 'text-white',
    'white': 'text-white',
    'transparent': 'text-transparent',
  };
  
  return commonColors[value.toLowerCase()] ? [commonColors[value.toLowerCase()]] : null;
};

/**
 * Background color mapper
 */
const backgroundColorMapper: CSSToTailwindMapper = (value: string) => {
  const commonColors: Record<string, string> = {
    '#000': 'bg-black',
    '#000000': 'bg-black',
    'black': 'bg-black',
    '#fff': 'bg-white',
    '#ffffff': 'bg-white',
    'white': 'bg-white',
    'transparent': 'bg-transparent',
  };
  
  return commonColors[value.toLowerCase()] ? [commonColors[value.toLowerCase()]] : null;
};

/**
 * Border radius mapper
 */
const borderRadiusMapper: CSSToTailwindMapper = (value: string) => {
  const map: Record<string, string> = {
    '0px': 'rounded-none',
    '2px': 'rounded-sm',
    '4px': 'rounded',
    '6px': 'rounded-md',
    '8px': 'rounded-lg',
    '12px': 'rounded-xl',
    '16px': 'rounded-2xl',
    '24px': 'rounded-3xl',
    '9999px': 'rounded-full',
    '50%': 'rounded-full',
  };
  return map[value] ? [map[value]] : null;
};

/**
 * Position mapper
 */
const positionMapper: CSSToTailwindMapper = (value: string) => {
  const map: Record<string, string> = {
    'static': 'static',
    'fixed': 'fixed',
    'absolute': 'absolute',
    'relative': 'relative',
    'sticky': 'sticky',
  };
  return map[value] ? [map[value]] : null;
};

/**
 * Top/Right/Bottom/Left mappers
 */
const topMapper: CSSToTailwindMapper = (value: string) => {
  if (value === '0' || value === '0px') return ['top-0'];
  const scale = convertSpacingValue(value);
  return scale ? [`top-${scale}`] : null;
};

const rightMapper: CSSToTailwindMapper = (value: string) => {
  if (value === '0' || value === '0px') return ['right-0'];
  const scale = convertSpacingValue(value);
  return scale ? [`right-${scale}`] : null;
};

const bottomMapper: CSSToTailwindMapper = (value: string) => {
  if (value === '0' || value === '0px') return ['bottom-0'];
  const scale = convertSpacingValue(value);
  return scale ? [`bottom-${scale}`] : null;
};

const leftMapper: CSSToTailwindMapper = (value: string) => {
  if (value === '0' || value === '0px') return ['left-0'];
  const scale = convertSpacingValue(value);
  return scale ? [`left-${scale}`] : null;
};

/**
 * Master mapping of CSS properties to Tailwind converters
 * Only includes properties that can be deterministically converted
 */
export const CSS_TO_TAILWIND_MAP: Record<string, CSSToTailwindMapper> = {
  // Display
  'display': displayMapper,
  
  // Flexbox
  'justify-content': justifyContentMapper,
  'align-items': alignItemsMapper,
  'flex-direction': flexDirectionMapper,
  'flex-wrap': flexWrapMapper,
  'gap': gapMapper,
  
  // Spacing - Padding
  'padding': paddingMapper,
  'padding-top': paddingTopMapper,
  'padding-right': paddingRightMapper,
  'padding-bottom': paddingBottomMapper,
  'padding-left': paddingLeftMapper,
  
  // Spacing - Margin
  'margin': marginMapper,
  'margin-top': marginTopMapper,
  'margin-right': marginRightMapper,
  'margin-bottom': marginBottomMapper,
  'margin-left': marginLeftMapper,
  
  // Sizing
  'width': widthMapper,
  'height': heightMapper,
  
  // Typography
  'font-size': fontSizeMapper,
  'font-weight': fontWeightMapper,
  'text-align': textAlignMapper,
  
  // Colors
  'color': colorMapper,
  'background-color': backgroundColorMapper,
  
  // Borders
  'border-radius': borderRadiusMapper,
  
  // Positioning
  'position': positionMapper,
  'top': topMapper,
  'right': rightMapper,
  'bottom': bottomMapper,
  'left': leftMapper,
};

/**
 * Tailwind breakpoint mapping for media queries
 */
export const MEDIA_QUERY_BREAKPOINTS = [
  { prefix: 'sm', minWidth: 640 },
  { prefix: 'md', minWidth: 768 },
  { prefix: 'lg', minWidth: 1024 },
  { prefix: 'xl', minWidth: 1280 },
  { prefix: '2xl', minWidth: 1536 },
];

/**
 * Check if a CSS property can be converted to Tailwind
 */
export function isConvertibleProperty(property: string): boolean {
  return property in CSS_TO_TAILWIND_MAP;
}

/**
 * Convert a CSS declaration to Tailwind classes
 * Returns null if conversion is not possible
 */
export function convertDeclarationToTailwind(
  property: string,
  value: string
): string[] | null {
  const mapper = CSS_TO_TAILWIND_MAP[property];
  if (!mapper) {
    return null;
  }
  
  return mapper(value);
}
