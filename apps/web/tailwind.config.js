/** Tailwind: CMS boje cm-* (ADR 0040) i radijusi; portal koristi --br-* i vrijednosti iz Figme. Material/Stitch tokeni (--c-*) uklonjeni 7. 12. 2026. */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', '../../packages/ui/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
  "colors": {
    /* CMS tema (Figma 368:64210): svijetla/tamna preko data-tema na .cms-theme */
    "cm": {
      "app": "var(--cm-pozadina-aplikacija)",
      "okvir": "var(--cm-pozadina-okvir)",
      "pov": "var(--cm-pozadina-povrsina)",
      "pov2": "var(--cm-pozadina-povrsina-2)",
      "hover": "var(--cm-pozadina-hover)",
      "akt": "var(--cm-pozadina-aktivno)",
      "overlay": "var(--cm-pozadina-overlay)",
      "t1": "var(--cm-tekst-primarni)",
      "t2": "var(--cm-tekst-sekundarni)",
      "t3": "var(--cm-tekst-tercijarni)",
      "tnb": "var(--cm-tekst-na-brendu)",
      "tb": "var(--cm-tekst-brend)",
      "ob": "var(--cm-obrub-primarni)",
      "obj": "var(--cm-obrub-jaki)",
      "fok": "var(--cm-obrub-fokus)",
      "br": "var(--cm-brend-primarna)",
      "brh": "var(--cm-brend-primarna-hover)",
      "brb": "var(--cm-brend-blijeda)",
      "i1": "var(--cm-ikona-primarna)",
      "i2": "var(--cm-ikona-sekundarna)",
      "ok": "var(--cm-uspjeh-tekst)",
      "ok-bg": "var(--cm-uspjeh-pozadina)",
      "ok-ob": "var(--cm-uspjeh-obrub)",
      "up": "var(--cm-upozorenje-tekst)",
      "up-bg": "var(--cm-upozorenje-pozadina)",
      "up-ob": "var(--cm-upozorenje-obrub)",
      "er": "var(--cm-greska-tekst)",
      "er-bg": "var(--cm-greska-pozadina)",
      "er-ob": "var(--cm-greska-obrub)",
      "in": "var(--cm-info-tekst)",
      "in-bg": "var(--cm-info-pozadina)",
      "in-ob": "var(--cm-info-obrub)",
      "ne": "var(--cm-neutralno-tekst)",
      "ne-bg": "var(--cm-neutralno-pozadina)",
      "lj-bg": "var(--cm-ljubicasta-pozadina)",
      "lj-ob": "var(--cm-ljubicasta-obrub)"
    },
  },
  "borderRadius": {
    "cm-k": "var(--cm-radius-kontrola)",
    "cm-c": "var(--cm-radius-kartica)",
    "cm-o": "var(--cm-radius-okvir)",
    "DEFAULT": "var(--r-sm, 0.125rem)",
    "lg": "var(--r-lg, 0.25rem)",
    "xl": "var(--r-xl, 0.5rem)",
    "full": "var(--r-full, 0.75rem)"
  },
},
  },
  plugins: [require('@tailwindcss/forms'), require('@tailwindcss/container-queries')],
};
