# Block 1 color reference

The final HEX assignments are in the [Vault color register](vault-color-register.md). The register covers all 199 names in the game picker, including Pokémon, and gives every registered game/classification its own globally unique six-digit HEX code. Similar tones may look almost identical; their codes remain distinct.

These are internal display colors. They do not claim to be official game or publisher colors. A classification with no matching entry has no canonical color; the resolver does not invent a color for it.

## How Block 1 selects a color

- `vaultCanonicalColor` in `src/utils/vault-canonical-color.js` resolves a stored game and classification to one exact HEX code.
- Games organized by printed color use the first recorded color/element. For a multicolor card, later colors remain stored, but the first is the single display color.
- Games organized by card type use the registered type, subtype, or faction mapping. Specific aliases are normalized where one printed label maps to a broader class.
- Pokémon keeps its existing 17 type and subtype assignments in `src/store/vault-pokemon-colors.js`.
- The HEX value is converted to RGB and classified into exactly one of the 24 zones below by `src/utils/vault-color-zone.js`.

## The 24 RGB zones

The classifier applies the rules in order. RGB is normalized to 0–1; hue is measured in degrees; lightness and saturation use HSL values. Boundaries start the next zone, so a color can belong to only one zone.

| Zone | Name | RGB rule |
| ---: | --- | --- |
| 01 | black | Lightness below 0.18 |
| 02 | gray | Saturation below 0.15, except the white range |
| 03 | white | Lightness at least 0.90 with saturation below 0.35 or RGB channel spread at most 0.06; also low-saturation colors at lightness 0.85 or higher |
| 04 | brown | Hue 15° to under 45°, lightness 0.18 to under 0.40, and saturation at least 0.15 |
| 05 | red | Hue 0° to under 12° |
| 06 | red-orange | Hue 12° to under 22° |
| 07 | orange | Hue 22° to under 32° |
| 08 | orange-gold | Hue 32° to under 42° |
| 09 | gold | Hue 42° to under 52° |
| 10 | yellow | Hue 52° to under 70° |
| 11 | yellow-green | Hue 70° to under 105° |
| 12 | green | Hue 105° to under 145° |
| 13 | mint | Hue 145° to under 170° |
| 14 | teal | Hue 170° to under 188° |
| 15 | cyan | Hue 188° to under 202° |
| 16 | water-blue | Hue 202° to under 217° |
| 17 | blue | Hue 217° to under 235° |
| 18 | indigo | Hue 235° to under 255° |
| 19 | blue-violet | Hue 255° to under 275° |
| 20 | purple | Hue 275° to under 293° |
| 21 | purple-pink | Hue 293° to under 315° |
| 22 | magenta | Hue 315° to under 335° |
| 23 | pink | Hue 335° to under 350° |
| 24 | rose-red | Hue 350° to under 360° |

Zone 04 takes precedence over the hue bands for qualifying dark, saturated orange-brown colors. The gray and white rules take precedence over the hue bands for achromatic or near-achromatic colors. The boundaries partition RGB values; they are color lookup regions, not a claim that human vision perceives each region as equally large.

## Maintenance

Run `node scripts/generate-vault-color-register.js` after changing the palette. It updates the CSS tokens and splits the complete register into parts below 300 lines. The generator fails if a registered game is missing, an assignment is not a six-digit HEX, a HEX or CSS token is reused, a classification is named `unknown`, or one of the 24 zones is empty. Tests cover full game coverage, token and code uniqueness, representative RGB boundaries, and resolver behavior.
