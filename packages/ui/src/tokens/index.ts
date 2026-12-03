/* GENERISANO iz tokens.json (npm run tokens -w packages/ui). Ne mijenjati ručno. */
export const tokens = {
  "color": {
    "gray": {
      "25": "#fdfdfd",
      "50": "#fafafa",
      "100": "#f5f5f5",
      "200": "#e5e5e5",
      "300": "#d4d4d4",
      "400": "#a3a3a3",
      "500": "#737373",
      "600": "#525252",
      "700": "#404040",
      "800": "#262626",
      "900": "#171717",
      "950": "#0a0a0a"
    },
    "purple": {
      "25": "#fcfaff",
      "50": "#f9f5ff",
      "100": "#f4ebff",
      "200": "#e9d7fe",
      "300": "#d6bbfb",
      "400": "#b692f6",
      "500": "#9e77ed",
      "600": "#7f56d9",
      "700": "#6941c6",
      "800": "#53389e",
      "900": "#42307d",
      "950": "#2c1c5f"
    },
    "navy": {
      "25": "#f5f8fc",
      "50": "#edf2f8",
      "100": "#d9e3ef",
      "200": "#b5c8de",
      "300": "#87a5c7",
      "400": "#5479a8",
      "500": "#2a5688",
      "600": "#0b3a6b",
      "700": "#062343",
      "800": "#051c36",
      "900": "#041529",
      "950": "#020d1a"
    },
    "blue": {
      "25": "#f5faff",
      "50": "#eff8ff",
      "100": "#d1e9ff",
      "200": "#b2ddff",
      "300": "#84caff",
      "400": "#53b1fd",
      "500": "#2e90fa",
      "600": "#1570ef",
      "700": "#175cd3",
      "800": "#1849a9",
      "900": "#194185",
      "950": "#102a56"
    },
    "green": {
      "25": "#f6fef9",
      "50": "#edfcf2",
      "100": "#d3f8df",
      "200": "#aaf0c4",
      "300": "#73e2a3",
      "400": "#3ccb7f",
      "500": "#16b364",
      "600": "#099250",
      "700": "#087443",
      "800": "#095c37",
      "900": "#084c2e",
      "950": "#052e1c"
    },
    "success": {
      "50": "#ecfdf3",
      "200": "#abefc6",
      "500": "#17b26a",
      "600": "#079455",
      "700": "#067647"
    },
    "warning": {
      "50": "#fffaeb",
      "200": "#fedf89",
      "500": "#f79009",
      "600": "#dc6803",
      "700": "#b54708"
    },
    "error": {
      "50": "#fef3f2",
      "200": "#fecdca",
      "500": "#f04438",
      "600": "#d92d20",
      "700": "#b42318"
    },
    "institution": {
      "mtto-primary": "#234696",
      "navy": "#2e318f",
      "navy-dark": "#1a1e5c",
      "neretva-cyan": "#00abeb",
      "eko-green": "#13693f",
      "herzeg-gold": "#fadc12",
      "deep": "#062343"
    }
  },
  "radius": {
    "xs": "3px",
    "sm": "6px",
    "md": "8px",
    "lg": "10px",
    "xl": "12px",
    "2xl": "16px",
    "3xl": "24px",
    "full": "9999px"
  },
  "shadow": {
    "xs": "0 1px 2px rgba(10,13,18,0.05)",
    "skeuomorphic": "0 1px 2px rgba(10,13,18,0.05), inset 0 -2px 0 rgba(10,13,18,0.05), inset 0 0 0 1px rgba(10,13,18,0.18)",
    "lg": "0 12px 16px -4px rgba(10,13,18,0.08), 0 4px 6px -2px rgba(10,13,18,0.03)",
    "xl": "0 20px 24px -4px rgba(10,13,18,0.08), 0 8px 8px -4px rgba(10,13,18,0.03)",
    "2xl": "0 24px 48px -12px rgba(10,13,18,0.18)"
  },
  "font": {
    "sans": "'Inter Variable', 'Inter', system-ui, sans-serif",
    "portal": "'Public Sans', 'Inter Variable', system-ui, sans-serif",
    "display": "'Roboto Flex Variable', 'Roboto Flex', 'Roboto', sans-serif",
    "kicker": "'Space Grotesk', system-ui, sans-serif",
    "mono": "'Roboto Mono', ui-monospace, monospace"
  },
  "text": {
    "xs": [
      "12px",
      "18px"
    ],
    "sm": [
      "14px",
      "20px"
    ],
    "md": [
      "16px",
      "24px"
    ],
    "lg": [
      "18px",
      "28px"
    ],
    "xl": [
      "20px",
      "30px"
    ],
    "display-xs": [
      "24px",
      "32px"
    ],
    "display-sm": [
      "30px",
      "38px"
    ],
    "display-md": [
      "36px",
      "44px"
    ],
    "display-lg": [
      "48px",
      "60px"
    ],
    "display-xl": [
      "60px",
      "72px"
    ]
  },
  "layout": {
    "container": "1280px",
    "gutter": "32px",
    "gutter-mobile": "16px"
  },
  "motion": {
    "fast": "150ms",
    "base": "200ms",
    "slow": "250ms",
    "ease": "cubic-bezier(.2,.6,.3,1)"
  }
} as const;

export type ColorScale = keyof typeof tokens.color;
/** CSS varijabla za token, npr. cssVar('gray', 600) → var(--mtto-gray-600) */
export const cssVar = (scale: ColorScale, step: string | number) => `var(--mtto-${scale}-${step})`;
