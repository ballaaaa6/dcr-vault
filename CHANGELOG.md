## 2026-12-09 - Require End-to-End Task Completion in Workspace Rules

- Add a rule to `AGENTS.md` (`Finish work before publishing`) requiring every task to be completed end-to-end and left live: rebuild artifacts, sync them to production, restart services, bust caches, commit and push, and verify the live result, stopping only when blocked by missing credentials or access.

## 2026-12-09 - Show Printed Card Numbers and Separate Promo Sets, and Bust Catalog Cache

- Refresh the catalog database so cards show printed `x/y` numbers (for example Lorcana `16/207`, Pokemon `001/072`, Star Wars: Unlimited `001/252`) and promo cards live in their own promo sets (for example Lorcana `16/P4` in `[P4]-Promo Set 4`), while `collector_no` keeps the bare number so number search and wishlists keep working.
- Bump catalog browser and Cloudflare Edge cache versions (`_v=12`, `v13`) in `src/store/catalog.js` and `functions/api/catalog/[[path]].js` so the rebuilt catalog refreshes immediately on live requests.

## 2026-12-09 - Streamline Card Search Filters into Single Weighted Desktop Row

- Shorten `Language` and `Card Type` filter placeholders (`Any lang`, `Any type`) in `src/pages/card-search-view.js` and enforce single-line ellipsis on `.card-search-field .catalog-select__placeholder` in `src/styles/card-search.css` so every filter pill stays one line tall.
- Remove the redundant `Exact card number` filter and `More filters` toggle from Card Search (`card-search-view.js`, `card-search.js`, `card-search-filters.js`), keeping all six core filters (`Game`, `Language`, `Set`, `Rarity`, `Card Type`, `Subtype`) visible directly.
- Update `.card-search-filters` in `src/styles/card-search.css` to a single weighted 6-column row on desktop (`> 1024px`, giving `Set` more room and compacting `Language`, `Card Type`, and `Subtype`), wrapping to 3x2 on tablet (`<= 1024px`) and 2x3 on mobile portrait (`<= 640px`).
- Update `cardSearchSkeleton` in `src/components/page-skeleton.js` and `src/pages/card-search-filters.test.js` to match the 6-filter layout.

## 2026-12-09 - Step Down Card Inspector Text Body Hierarchy

- Adjust `.holo-text-body` in `src/styles/card-holo-modal.css` to use `--font-size-small` and `--dcr-text-secondary` with a `6px` gap in `.holo-text-entry` so ability and attack descriptions sit one visual level below `.holo-text-heading` while remaining distinct from `.holo-flavor-text`.

## 2026-12-08 - Fill Card Inspector Panel Evenly, Render Structured Ability/Rule Badges, and Bust Catalog Cache

- Update Page 1 of the card inspector (`catalog-card-details.js`, `card-holo-modal.css`) with soft framed white cells, full-height vertical distribution on desktop, and adaptive single-column rows when a card has 6 or fewer overview fields.
- Upgrade Page 2 text parsing and rendering (`catalog-card-details.js`, `card-holo-modal.js`, `card-holo-modal.css`) to render framed white text cards with compact `Ability`, `Rule`, `Trigger`, `Inherited`, `Security`, and `Back` badges.
- Bump catalog browser and Cloudflare Edge cache versions (`_v=11`, `v12`) in `src/store/catalog.js` and `functions/api/catalog/[[path]].js` so enriched metadata (`artist`, `series`, `variant`, `flavor_text`, `details`, and multi-part card text) refreshes immediately on live requests.

## 2026-12-08 - Redesign Card Inspector into 2-Page Panel with LOCAL/EN Switch

- Redesign the card detail modal right-hand panel (`card-holo-modal.js`, `card-holo-modal.css`, `catalog-card-details.js`) into a 2-page specs box using the shared `corner-switch` toggle (`cornerSwitchIcon` / `animateCornerSwitch`), hidden automatically when a card has no Page 2 details.
- Organize Page 1 (Overview) into a broad-to-narrow mixed full-width and 2-column grid (`Game | Language`, full-width clean `Set`, `Set Code | Card Number`, `Card Type | Subtype`, `Release Date | Artist`, plus optional `Series` and `Variant / Finish`), omitting empty fields and auto-expanding lone odd items to full width.
- Add Page 2 (Details) matching Page 1 height with internal scroll for prioritized per-game key stats (`details` / `details_json`), formatted card text/abilities/attacks (splitting `||` entries with emphasized headers), and italic flavor text.
- Default the card inspector to the card's local language and add a compact segmented `LOCAL / EN` toggle pill in the heading row whenever a non-English card includes differing English translations.

## 2026-12-08 - Fix Card Inspector Opening Wrong Card on Duplicate card_uid

- Limit shared Pac-Man pagination to seven visible pages with first and last controls.

- Centralized Pac-Man pagination and used it for card inspection and label sheet previews.

- Bind Card Search and Wishlist card inspection (`data-card-inspect`) and wishlist toggles (`data-card-index`) to each rendered card's exact array index in `card-search-view.js` and `card-search.js` instead of looking up the first matching `(game, card_uid, lang)` key, fixing mismatches when multiple cards in a set share a `card_uid` (such as Pokémon `30C` `#004` Illumise and `#4` Charizard).

## 2026-12-08 - Remove Card Stage Dark Frame and All Holographic Effects

- Remove the padded dark radial-gradient background and `transform-style: preserve-3d` on `.holo-card-stage` (`card-holo-modal.css`, `card-holo-effects.css`) so the stage plane no longer frames or slices across the tilting/flipping card.
- Remove all holographic, shine, and glare overlays, effect labels (`Matte Glare`, etc.), rarity shader stylesheets (`card-holo-rarities.css`, `card-holo-rarities-extra.css`), unused holo tokens in `tokens.css`, glare/background springs in `card-spring.js`, and `public/assets/holo/` texture assets while keeping clean 3D tilt, card flip with real backs, and rarity tier badges.

## 2026-12-08 - Fix Card Tilt and Flip Rendering

- Keep card images and light effects on their respective faces to prevent overlapping 3D layers from cutting across the image, and remove the dark edge from the pointer glare.

## 2026-12-08 - Add Grid Hover Holo and 360° Spin-Up Modal Entrance

- Upgrade Card Search and Wishlist grid cards (`card-search-view.js`, `card-search.js`, `card-search.css`) to render `.holo-card-stage` with rarity-specific holo shaders, randomized `--seedx`/`--seedy`/`--cosmosbg`, and spring-physics 3D tilt (`bindCardTilt`), while keeping List view thumbnails clean and compact.
- Add a 360° spin-up popover entrance animation (`animatePopoverEntrance` using `SPRING_PRESETS.popover`) in `card-holo-modal.js` and `card-holo-modal.css` when inspecting a card from its grid position, and import `card-holo-effects.css`, `card-holo-rarities.css`, and `card-holo-rarities-extra.css`.

## 2026-12-08 - Redesign Card Box, add 3D Holo Modal, and Card Back Resolver

- Redesign Card Search and Wishlist cards with a floating `heartCheckbox` wishlist toggle, full-width `Game · Language` header, single-line set label, `#number · year` footer, rarity tier badges, and subtle grid hover elevation.
- Add the 2-column 3D Holo Modal (`card-holo-modal.js`) with pointer-reactive holographic foil effects, card flip animation, full card specifications, bidirectional wishlist sync, and keyboard/button navigation.
- Integrate rarity-to-holo effect resolution (`card-holo-rarity.js`) and game/era-aware card back resolution (`card-back-resolver.js`) across the 35 major catalog games.

## 2026-12-08 - Add Yu-Gi-Oh! Spanish, Vanguard Thai, Pokémon vintage & EU image backfill, and Weiss Schwarz Blau dates

- Add Yu-Gi-Oh! Spanish (`es`, 14,507 cards / 45,254 set printings across 1,045 sets, 1999–2027) and Cardfight!! Vanguard Thai (`th`, 8,417 cards across 160 sets, 2022–2026).
- Add vintage Pokémon sets with localized card images for Thai (13 Sun & Moon sets, 2,540 cards, 2019–2020), Spanish (18 Base–HGSS–COL sets, 1,969 cards, 1999–2011), and Portuguese (5 HGSS–COL sets, 508 cards, 2010–2011), and backfill European Pokémon card images (`de`, `fr`, `it`, `es`, `pt` all >99.8% coverage).
- Enrich official release dates (2022–2026) for all 81 active Weiss Schwarz Blau sets.
- Bump catalog browser and Cloudflare Edge cache versions (`_v=10`, `v11`) so new languages, vintage sets, images, and release dates appear immediately in Card Search.

## 2026-12-08 - Add WIXOSS Japanese and Duel Masters Japanese catalogs

- Add official Japanese WIXOSS (10,839 cards across 284 sets, 2014–2026) and Duel Masters Japanese (24,135 cards across 400 sets, 2002–2026) from Takara Tomy.
- Bump catalog browser and Cloudflare Edge cache versions (`_v=9`, `v10`) so new Japanese sets appear immediately in Card Search.

## 2026-12-08 - Expand Yu-Gi-Oh! Rush Duel and add Disney Lorcana Japanese

- Expand Yu-Gi-Oh! Rush Duel to all 340 packs (5,112 cards, 2020–2026) with official Japanese pack names and release dates.
- Add official Japanese Disney Lorcana (2,816 cards across 17 sets with Japanese card images from Takara Tomy).
- Bump catalog browser and Cloudflare Edge cache versions (`_v=8`, `v9`) so updated sets appear immediately in Card Search.

## 2026-12-08 - Index Yu-Gi-Oh! OCG JP (1,528 sets) and fix release dates across 5 more games

- Index authentic Yu-Gi-Oh! OCG Japanese prints (`prints_ocg_jp`, 41,762 cards across 1,528 OCG sets from 1999–2026) instead of duplicated TCG sets.
- Fix release-date ordering for Sorcery: Contested Realm, Duel Masters, CookieRun: Braverse, Ultraman, and Battle Spirits JP.
- Bump catalog browser and Cloudflare Edge cache versions (`_v=7`, `v8`) so updated sets and release dates take effect immediately.

## 2026-12-08 - Add 1996-2006 Japanese Pokémon vintage sets

- Add 109 pre-DP Japanese Pokémon TCG vintage sets (4,537 cards, 100% with Japanese card images) covering 1996–2006: Base Set (Expansion Pack & No Rarity), Jungle, Fossil, Rocket Gang, Gym, Vending Series 1–3, Southern Island, Neo 1–4, VS, Web, e-Card, ADV, PCG, and vintage Japanese promos.
- Bump catalog browser and Cloudflare Edge cache versions (`_v=6`, `v7`) so newly indexed Japanese vintage sets appear immediately in Card Search.

## 2026-12-08 - Show all catalog sets and fix release-date sorting across games

- Remove the 500-set truncation limit in the catalog API so large games (Pokémon, Magic: The Gathering, Yu-Gi-Oh!, Weiss Schwarz, Cardfight!! Vanguard) list all sets in Card Search.
- Fix anomalous set release dates across Pokémon (JP/KO), Yu-Gi-Oh! (all languages), Digimon, One Piece, hololive, Gundam, Weiss Schwarz, Cardfight!! Vanguard, and Grand Archive, and group Pokémon promo set codes cleanly at the bottom.
- Bump catalog browser and Cloudflare Edge cache versions (`_v=5`, `v6`) so updated set lists and dates take effect immediately.

## 2026-12-08 - Sort Card Search sets newest-first and rarities least-to-most rare

- Sort Card Search `Set` filter options from newest to oldest release, placing ongoing, promotional, and undated sets at the bottom.
- Sort Card Search `Rarity` filter options from least rare to most rare.
- Bump catalog browser and Cloudflare Edge cache versions (`_v=4`, `v5`) so updated filter ordering takes effect immediately.

## 2026-12-08 - Restore dropdown selection position

- Scroll shared single-choice dropdowns to the selected option when reopened, placing it at the top where space allows.

## 2026-12-08 - Sort Card Search games by popularity

- Order the Card Search `Game` filter options with the top 35 popular TCGs first, followed by all remaining games alphabetically (A–Z).

## 2026-12-08 - Fix catalog language mappings and refresh edge cache

- Map Phyrexian (`ph`) and MTG promo/novelty language codes (`tlh`, `qya`, `dw`, `grc`, `ar`, `he`, `la`, `sa`) plus catalog aliases (`jp`, `tc`, `sc`, `zht`, `zhs`) in `src/utils/card-language.js`.
- Bump catalog edge cache version to `v4` after removing regional-portal duplicate languages from One Piece, Union Arena, and Case Closed.

## 2026-12-02 - Restore condition badges

- Restore the original red condition badges in the Vault.

## 2026-12-02 - Add wave condition badges

- Give Vault condition badges a consistent pop-up paper wave design.

## 2026-12-02 - Explain disabled Add card buttons

- Show missing details in the card summary and matching hover guidance on disabled Add card buttons.

## 2026-12-02 - Clarify disabled Add card buttons

- Show disabled batch Add card buttons in gray in both card views.

## 2026-12-02 - Prevent incomplete card saves

- Prevent adding incomplete batch cards or cards still being identified, and show what needs attention.

## 2026-12-01 - Randomize card reading group sizes

- Choose two to four cards per Gemini request, subject to the image size limit and remaining cards.

## 2026-12-01 - Read up to five cards per Gemini request

- Group up to five card images within the existing payload limit, with single-card fallback for ambiguous results.

## 2026-12-01 - Prevent repeated card identification

- Disable identification controls immediately while requests start and while cards are queued or being analyzed; allow retry after completion or failure.

## 2026-12-01 - Trace batch card identification

- Record batch reading responses, recovery, applied values, edits and available browser snapshots for seven days.
- Apply nonempty Gemini readings over earlier edits in batch intake.

## 2026-12-01 - Prioritize card identification results

- Apply nonempty Gemini readings over earlier manual values and record the applied game in identification logs.

## 2026-12-01 - Improve Vault selection visibility

- Add a translucent white circle behind each Vault row selection heart.

## 2026-12-01 - Summarize Vault collections

- Show distinct sets and games above the Vault filters alongside the existing card count.

## 2026-12-01 - Add color-zone certificate artwork

- Show the approved day and night nature scenes according to each card's Vault color zone, with a universal fallback for unclassified cards.

## 2026-12-01 - Match showcase cards to Vault artwork

- Show each card’s Vault scene in showcases and use a yellow heart for the Favorites filter beside Select all.

## 2026-12-01 - Add paper-cut Vault row artwork

- Use five stable paper-cut designs per color zone for full-width Vault rows in both themes.

## 2026-12-01 - Strengthen selected compact Vault artwork

- Increase artwork visibility on the selected compact row while keeping unselected opacity unchanged.

## 2026-12-01 - Restore Vault row selection contrast

- Apply the existing selected and unselected opacity levels to compact color-zone artwork.

## 2026-12-01 - Add compact Vault row scenes

- Show new day and night landscape artwork for all 24 color zones in compact Vault rows, while retaining the full-width color backgrounds.

## 2026-12-01 - Place Vault scenes in selected-card panels

- Use color-zone day and night artwork in the selected card details and photo panels, and restore the row backgrounds.

## 2026-12-01 - Add color-zone Vault scenes

- Show approved day and night landscape scenes in Vault rows based on each card’s canonical color zone.

## 2026-12-01 - Add quick card re-scan

- Let users re-scan an identified card from its row and clarify the Cert number dice button with a tooltip.

## 2026-12-01 - Match disabled Vault photo buttons

- Match the disabled photo flip button to the corner button in both themes.

## 2026-12-01 - Fill Vault row backgrounds

- Extend unselected Vault row colors to the full height of each card.

## 2026-12-01 - Assign unique Block 1 color codes

- Assign globally unique six-digit HEX colors to all 199 registered games and their mapped classifications.
- Define a non-overlapping 24-zone RGB classifier, generate matching CSS tokens, connect the canonical resolver to Vault rows, and publish the complete color register.
- Add completeness, uniqueness, zone, and classification-resolution checks.

## 2026-12-01 - Remove artwork from unselected Vault rows

- Keep the existing background colors while hiding artwork in the unselected list.

## 2026-12-01 - Keep intake text effects around lettering

- Replace rectangular text backgrounds with text shadows across intake card headings, labels, and notices.

## 2026-12-01 - Use plain Pokémon compact row colors

- Replace Pokémon compact row artwork with the existing category color gradient.

## 2026-12-01 - Match Pokémon compact row opacity

- Apply the same selected and unselected compact row opacity stops to Pokémon artwork.

## 2026-12-01 - Adjust compact Vault color intensity

- Set the right edge of unselected and selected compact game rows to 50% and 80% opacity.

## 2026-12-01 - Highlight selected compact Vault rows

- Strengthen the existing game color gradient when a compact Vault row is selected.

## 2026-12-01 - Add color to compact Vault rows

- Fade non-Pokémon card colors from the right in unselected compact Vault rows, including two-color gradients.

## 2026-12-01 - Document Block 1 colors in English

- Translate the game research and color plan into English, and document the actual color tokens and resolver behavior.

## 2026-12-01 - Color unopened Vault cards by game type

- Use each game's printed color axis or a stable game and card type tint in unselected Vault rows.
- Keep Pokémon's existing type backgrounds and make generic tints work in both themes.

## 2026-11-30 - Strengthen Vault artwork gradients

- Extend stronger card artwork colors to both edges in light and dark themes.

## 2026-11-30 - Add Vault artwork color gradients

- Blend each unselected card row with its artwork color in light and dark themes.

## 2026-11-30 - Refresh Vault card artwork

- Use transparent paper-cut artwork for unselected Vault rows in both themes.

## 2026-11-30 - Document certificate artwork composition

- Describe how future certificate backgrounds fade from the right into the panel background.

## 2026-11-30 - Add Yu-Gi-Oh! origami certificate backgrounds

- Select paired day and night artwork by monster attribute or Spell and Trap category.

## 2026-11-30 - Anchor certificate backgrounds to bottom right

- Align certificate background artwork to the lower right while preserving its aspect ratio.

## 2026-11-30 - Expand certificate background artwork

- Add matching day and night artwork for major card games and shared game groups.

## 2026-11-30 - Add nighttime Certificate Lookup artwork

- Add aligned night variants for all 18 certificate backgrounds and blend the artwork into the dark panel.

## 2026-11-30 - Add Dark Mode background artwork

- Use alternate artwork in Home, Login, Privacy, Add Card, Labels, Showcase, and Profile.
- Adjust the cherry branch lighting for Dark Mode while retaining its animation.

## 2026-11-30 - Stabilize the Print queue during scrolling

- Keep the queue cover attached to the sticky heading using CSS.

## 2026-11-30 - Fix Home and Labels artwork

- Render Home glitter on a transparent layer and align Labels artwork from the top right.
- Hide the Print queue frame above the sticky heading.

## 2026-11-30 - Refine the Labels print queue and restore Home glitter

- Clip scrolling queue rows at the sticky heading and blend the queue artwork into the panel in both themes.
- Restore the Home artwork glitter effect in light and dark mode.

## 2026-11-30 - Refine navigation and page visuals

- Restore Home artwork, refine the label queue header, and remove the profile subtitle.
- Use a compact avatar menu and an animated day/night theme switch.

## 2026-11-30 - Add Light and Dark themes

- Replace Documentation in the account menu with a Dark mode switch, follow the device theme by default, and remember the chosen theme in the browser.
- Theme shared controls and every page, while preserving the certificate and label export colors.

## 2026-11-30 - Show and search redemption codes

- Show each redemption code alongside its name and support searching by either value.

## 2026-11-30 - Hold trash animation during deletion

- Keep the trash lid open while deletion or confirmation is pending, then close it when finished.

## 2026-11-30 - Refine vault capacity colors

- Keep remaining slots gray, highlight low capacity in orange, and show a red full state.

## 2026-11-30 - Share animated trash button

- Reuse the Labels trash icon and animation for label queues, showcases, and closed codes.

## 2026-11-30 - Show vault capacity

- Show account capacity and remaining slots below the Vault heading while keeping filtered counts distinct.

## 2026-11-30 - Streamline vault code management

- Copy newly created codes automatically and return to the list.
- Align code actions and allow closed codes to be removed while preserving redeemed capacity.

## 2026-11-30 - Share photo upload icon

- Replace image upload placeholders with the shared blue picture icon and bring the batch upload icon closer to its heading.

## 2026-11-30 - Refine vault codes

- Compact code cards, improve copy feedback and use the app confirmation dialog.
- Generate ten-character redemption codes and remove the two unused unrecoverable legacy codes.

## 2026-11-30 - Increase account capacity prominence

- Enlarge the account capacity line and include the cards label in its red count.

## 2026-11-30 - Compact code cards

- Collapse code cards by default and show redemption history directly when opened.
- Rename the create action to + Create.

## 2026-11-30 - Share compact text-only search height

- Apply the compact search height to text-only search bars throughout the app.

## 2026-11-30 - Highlight account capacity

- Emphasize the card count in the account menu in red while keeping supporting text gray.

## 2026-11-30 - Redesign code cards

- Add a single-use option to Maximum uses.
- Present codes as cards with distinct status badges, close controls, and copying for newly created codes across sessions; older codes remain unrecoverable.

## 2026-11-30 - Arrange code filters and search

- Place filters before the full-width, compact search field on Manage Codes.

## 2026-11-30 - Tighten vault capacity spacing

- Reduce the gap above the invitation row to make the capacity card more compact.

## 2026-11-30 - Compact code search

- Reduce the Manage Codes search field width to fit its placeholder.

## 2026-11-30 - Highlight invitation reward

- Emphasize the 50-slot invitation reward with the shared red color and section-title size.

## 2026-11-30 - Compact vault invitation

- Shorten the invitation text and buttons and arrange them in a responsive row.

## 2026-11-30 - Adjust vault capacity layout

- Extend the capacity bar across the card and align the invitation and redemption buttons to the right with swapped emphasis.

## 2026-11-30 - Highlight vault capacity

- Make the used card count prominent and show remaining space with a capacity bar.

## 2026-11-30 - Clarify invitation rewards

- Highlight the 50-card reward and explain that both people receive it when a friend joins through the link.

## 2026-11-30 - Code dialog layout

- Show all quantity choices when opened and arrange both fields in one row.
- Separate the scrollable code list from the create button and refine its empty state.

## 2026-11-30 - Code creation controls

- Use shared rounded inputs and editable quantity choices for code creation, with independent unlimited cards and uses.
- Remove expiration from new codes while retaining existing code expiry.

## 2026-11-30 - Vault capacity

- Count saved cards against a 100-card starting capacity. Batch upload accepts up to the available slots.
- Add two-sided invitation rewards, capacity redemption codes, and owner-only code management.

## 2026-11-30 - Arrange mobile navigation horizontally

- Arrange the expanded navigation in horizontal rows on smaller screens.

## 2026-11-30 - Keep corner switch visible

- Keep the card corner image switch visible without hovering.

## 2026-11-30 - Label circular actions

- Show the shared action tooltip on the favorite button and document the convention for new red circular controls.

## 2026-11-30 - Soften batch Cert text

- Match the Cert text beside card names to the supporting card details.

## 2026-11-30 - Shorten removal confirmation

- Make the batch removal message more concise.

## 2026-11-30 - Clarify quick card controls

- Shorten the condition placeholder and show the Cert number beside the card name.

## 2026-11-30 - Improve batch card review

- Improve upload scrolling, status filters, and quick condition and Cert controls.

## 2026-11-30 - Unify progress bars

- Use a reusable red gradient progress bar with a glowing tip and shimmer for image uploads and identification.

## 2026-11-30 - Clarify Add Card upload and filters

- Explain the empty upload steps, show remaining batch capacity and filter counts, and keep other cards collapsed when deleting the open card.

## 2026-11-30 - Improve batch image upload

- Show upload guidance for empty batches, limit each selection to 50 images, and distinguish saved cards.

## 2026-11-30 - Simplify Add Card batch controls

- Start new card drafts from front image uploads and require a front image to save.
- Use shared heart selectors and animated red remove buttons, color-code batch statuses, and simplify batch actions.

## 2026-11-30 - Restore original card-reading instructions

- Remove successfully saved cards from the Add Card batch when returning to the page.

- Use the original single-card prompt for each batch image and recover missing fields per card while sharing request admission.

## 2026-11-30 - Restore batch card editor and reading

- Restore the original card editor inside batch cards and recover failed intake workflow starts.

## 2026-11-30 - Align batch deployment checks

- Update intake regression checks for the removal of daily and storage quotas and fixed request spacing while retaining atomic claims and scheduler validation.
- Remove limits on cards per batch and active batches; split large reading selections into bounded requests.

## Earlier batch intake work

- Add an isolated paired card-reading contract and single-attempt Gemini transport for future batch scheduling; it is not yet connected to card identification.
- Add intake draft and job persistence schema for the in-progress batch workflow.
- Add owner-scoped batch and card-draft endpoints with optimistic editing and bounded input.
- Add private draft-image upload and retrieval with optimistic concurrency and cleanup tracking.
- Add expiry and orphaned-image cleanup logic for batch drafts.
- Add atomic, owner-scoped intake job creation with configurable paired readings and a durable outbox.
- Add retryable dispatch of intake outbox notifications.
- Add a D1-backed single-lease scheduler with per-owner fair rotation and a configurable request interval.
- Add leased intake-job execution with stale-result guards and bounded retry handling.
- Add a queue consumer and scheduled recovery entry point for the in-progress intake worker.
- Split ambiguous paired readings into separately scheduled single-card jobs.
- Add draft-to-vault saving with a stable card ID and retryable image transfer.
- Add a browser client for the in-progress batch intake endpoints.
- Route new-card intake through the in-progress multi-card view while keeping card editing on the existing form.
- Add serialized per-card draft and image updates for the batch intake controller.
- Add a completion transition for finished batches so collectors can start another set of cards.
- Define Cloudflare queue and private image-storage bindings for the intake worker and Pages.
- Coordinate interactive and batch Gemini requests using a shared D1 lease and per-attempt interval.
- Enforce a configurable daily card-reading allowance per account for interactive and queued requests.
- Preserve and safely rebase local draft edits when unrelated server-side card details change.
- Show batch reading failures, quota waits, and unfinished photo transfers in the intake status.
- Limit draft-photo storage per account, including uploads and replaced objects awaiting cleanup.
- Allow users to stop queued readings and discard results from requests already in flight.
- Let users explicitly resolve conflicting edits from another session without silently discarding their input.
- Support removing individual draft photos without deleting the card.
- Let users resume other active batches, keep pending edits across page navigation, and continue a multi-image upload when one file fails.
- Show the number of selected cards ready to save and count identification progress only for cards with a completed reading.
- Strengthen per-image reading instructions and keep the queued prompt version when retrying or splitting jobs.
- Allow the image service to address independently versioned card photos while retaining existing image paths.
- Verify orphaned image cleanup retries after storage failures and remains possible after account removal.
- Begin moving private draft photos to the Oracle image service with separate one-use draft access grants.
- Route draft storage and cleanup through Oracle and remove R2 deployment bindings.
- Test Oracle draft object operations with scoped, one-use access grants.
- Verify Oracle confirms the exact draft image length and digest before recording an upload.
- Remove per-user daily reading and aggregate draft-storage quotas as requested.
- Remove the fixed intake request interval and obsolete deployment quota settings.
- Expose card classification details in batch review and preserve accurate inferred-field provenance.
- Validate draft image integrity before AI processing and avoid applying classifications for a conflicting user-selected game.
- Continue reading a valid card independently when its paired draft image is missing or corrupt.
- Reuse existing game and language suggestions in the batch card form.
- Restore full-size photo previews and link saved batch cards to the Vault.
- Explain private draft storage and Gemini photo analysis in the privacy policy.

- Let pointer movement select the original label positions through enlarged sheet previews.

- Rotate both complete A4 sheet previews to landscape and fit them vertically in the dialog.

- Match the sheet preview to the portrait A4 print layout and fit both sides in the dialog.

- Fit both full sheet previews in the dialog and enlarge paired labels beyond the sheet frames.

- Show landscape front and back sheet previews with synchronized label highlighting.

- Show History dates in English with abbreviated months and shorten the privacy note.

- Add a bulk Favorite button to the Vault selection toolbar.

- Added private per-card history for card details, acquisition information, and storage changes, with the latest events first and D1-compatible change tracking.

#

- Show the Vault favorite star before the card name so it remains visible when the name is truncated.

- Show the Showcase filters before storage locations in the Vault menu.

- Enlarge the Vault favorite star and move the Favorites filter into the card filter menu.

- Added private card favorites with an animated Vault star and filters in Vault and Showcase.

- Refine the certificate lookup disclosure wording.

- Shorten the certificate lookup disclosure.

- Move the certificate disclosure beneath the lookup heading and clarify that card details may change.

- Clarify that certificate details are owner-provided and do not confirm authenticity or condition.

- Block access to disabled Showcase links and show the saved sharing status in the Showcase list.

- Fit certificate viewer images and compact thumbnails into separate columns on mobile.

- Shorten the shared footer privacy message.
- Make each front and back image upload fill its available width on mobile.

- Prevent the Print queue background from covering Add certificates on mobile.

- Show selected Vault details and photo between card rows on mobile, and scroll to the details when opening or editing.

- Place Showcases above Storage location and Position in Vault private details.

- Place Showcases above Storage location in Vault private editing.

- Use the shared dropdown for Vault acquisition selection.

- Keep tall Vault edit forms sticky without an inner scrollbar.

- Keep Vault details available while scrolling in both edit modes.
- Show a tooltip for the random Cert number button.

- Show descriptive hover tooltips on red icon actions throughout the app.

- Place shared dialog close buttons across the top-right corner and document the reusable layout.

- Balance the collection deletion message and position its close button across the corner.

- Animate shared heart selection with a rising and falling wave.

- Align Vault Select all with the left edge of the card list.

- Shorten Vault deletion confirmation text and place its close button across the top-right corner.

- Make Vault selection controls and bulk action buttons more compact.

- Add heart selection and confirmed bulk deletion to Vault.

- Match the Add Card upload border reveal to the existing dashed outline.

- Apply the Home card border reveal to all six Add Card image upload fields.

- Shorten card image tooltip guidance on Add Card.

- Match certificate viewer copyright clearance to the page footer and give the remaining height to the image.

- Add help tooltips to all six card image upload headings.

- Center the certificate viewer heading, refine its controls and spacing, and keep its frame stable when changing images.

- Move the Card images corner switch inside the upper-right corner of its block.

- Fit the certificate image viewer popup around its image and controls while keeping the page visible behind it.

- Match the corner image switch to the red Vault image switch and flip its arrows along the Y axis.

- Add four back-corner photos to Card images, cycle them in Vault, and show them in the public certificate viewer.

- Avoid moving focus to Condition when opening an existing card for editing.

- Show the disabled Vault card-image flip button in light red.

- Add Change Card Details to edit an existing card and its photos while retaining its reserved certificate.

- Use the shared confirmation dialog for showcase deletion.

- Add a corner delete button and confirmation to each showcase.

- Render celebration fireworks above the ribbon and message.

- Display the first-card celebration on a curved red ribbon with matching curved text.

- Use a red background and white text for the first-card celebration.

- Match the first-card celebration message to the hero title size.

- Celebrate the first card added to an empty vault with a reusable randomized fireworks effect.
## Add Card image and field spacing - 2026-11-28
- Extend the image and details areas toward the aligned action row on desktop.

## Add Card bottom spacing - 2026-11-28
- Reduce desktop panel bottom padding to bring the action row down and extend the image areas.
 Changelog

## Add Card panel balance - 2026-11-28
- Expand the image areas and bring the aligned action row closer to the panel bottoms.

## Add Card action row clearance - 2026-11-28
- Balance the space above and below the action row and align both buttons using matching panel clearance.

## Add Card action spacing - 2026-11-28
- Match the spacing above both action areas so their buttons share the same vertical alignment.

## Add Card label alignment - 2026-11-28
- Align the first card details label with the image labels while retaining the shared action row.

## Add Card button alignment - 2026-11-28
- Center the identification button beside its notice and align both action buttons in a shared desktop row.

## Full set names in card reviews - 2026-11-28
- Prefer identifiable full official set names during repeated card identification.

## Card game suffix cleanup - 2026-11-28
- Remove generic card game suffixes from unmatched and ambiguous game names.

## Universal card game names - 2026-11-28
- Allow Gemini to identify any card game and normalize recognized names consistently when reading and saving cards.
- Preserve unknown or ambiguous names for review and support longer game names.

- Detect first-printing symbols during card identification and apply the latest reading to the set name.

## Card review evidence - 2026-11-28
- Use artwork, layout, and symbols alongside printed evidence during repeated card identification.

## Card artwork identification - 2026-11-28
- Use artwork and layout alongside printed evidence when identifying cards.

## Full official set names - 2026-11-28
- Ask Gemini not to shorten official set names while preserving abbreviations in those names.

- Review current card details against the image when identifying again, highlighting changes and locking fields while waiting.

## Complete missing card details - 2026-11-28
- Ask Gemini for all main card details and retry missing fields once, preserving available values and showing any remaining gaps.

## Complete card reading responses - 2026-11-28
- Explicitly require a value for every applicable field in the final Gemini response.

## Review card readings - 2026-11-28
- Ask Gemini to review and complete applicable card details, choosing the most likely value when uncertain.

## Simplify rarity prompt - 2026-11-28
- Ask Gemini for rarity as an uppercase abbreviation without game-specific prompt rules.

## Full language names - 2026-11-28
- Use the full language name from card identification through saved cards and labels, while retaining compatibility with older language codes; remove Language code from Edit card details.

## Local set names and labels - 2026-11-28
- Remove Series from intake, Vault and labels; identify the local set directly with Gemini.
- Remove card catalog lookup and reference image endpoints from the app.

## Local catalog review v4 - 2026-11-28
- Add a review-only Set options export and versioned SQL candidate with exact-language names, a duplicate/non-standalone crosswalk, manual evidence, and unresolved-field tracking.
- Add official product names for One Piece's available language catalogs and for Gundam's Japanese catalog; deduplicate combined One Piece card-origin codes and mark future products from publisher release dates.
- Keep the candidate local; do not upload or deploy it.

## Gemini 3.5 Flash-Lite high - 2026-11-27
- Use Gemini 3.5 Flash-Lite with high thinking for card identification.

## Local card series reading - 2026-11-27
- Ask Gemini for local series names only for Pokemon and Vanguard, leaving the series empty for other games and uncertain printings.

## Gemini 3.5 Flash high - 2026-11-27
- Use Gemini 3.5 Flash with high thinking for card identification.

## Restore Gemini card reading - 2026-11-27
- Remove the Z.ai trial and restore Gemini 3.6 Flash card identification.

## Z.ai card reading trial - 2026-11-27
- Add a switchable Z.ai vision reader while retaining Gemini.

## Default Gemini thinking - 2026-11-27
- Use the default thinking level for Gemini 3.6 Flash card reading.

## Restore Gemini 3.6 Flash - 2026-11-27
- Use Gemini 3.6 Flash with high thinking for card reading.

## High thinking for card reading - 2026-11-27
- Set Gemini card reading to high thinking.

## Gemini thinking level - 2026-11-27
- Set card reading to medium thinking and remove the small output-token cap to avoid truncating reasoning.

## Gemini card reader model - 2026-11-27
- Use Gemini 3.5 Flash-Lite for every card reading.

## Cross-game promotional rarity - 2026-11-27
- Ask Gemini for game-specific rarity codes and use Promo for promotional cards across games.
- Preserve rarity inference metadata without adding response fields.

## Direct multi-game card reading - 2026-11-27
- Read the front photo with a compact Gemini schema and fill editable original-language details directly, without catalog matching.
- Save game-neutral category, colors, subtype and inference metadata; use saved details for Vault, certificates and multilingual labels.

## Project workspace organization - 2026-11-25
- Keep project work, previews, temporary files, and worktrees within the project root.

## Retire old DCR Vault site - 2026-11-25
- Point image authorization to dcrcards.pages.dev before retiring the old Pages project.

# Gemini model for repeated readings

- Use Gemini 3.6 Flash for every card reading, including repeated readings.

# Repeated card identification

- Use Gemini 3.8 Flash when identifying the same front photo again, and label the button accordingly.

# Gemini model update

- Use Gemini 3.6 Flash for card identification.

# Calendar layout and duration

- Remove calendar scrollbars, paginate year selection, and refine range previews and duration labels.

# Date range display

- Keep selected date ranges visible in both calendars with pink endpoints and restore them after previews.

# Shared calendar improvements

- Add Today and Clear actions, configurable future dates, and date-range previews with durations.

# Search and showcase buttons

- Enlarge and thicken the search and showcase icons and tighten button spacing.

# Cert button animation

- Keep the random Cert button colored during its spin and fade it back as the animation finishes.

# Cert number button

- Switch the random Cert number button to a red background and white icon while pressed.

# Search and showcase buttons

- Add a white gallery icon to the red Showcase button and place search icons before their labels.
- Reduce the height of the certificate search field.

# Shared dropdown indicators

- Use the shared red color for dropdown indicators throughout the app.

# Shared close button animation

- Apply the shared hover and click animation to every dialog close button, including future instances.

# Showcase edit dialog

- Remove the Delete showcase button from the edit dialog.

# Vault showcase navigation

- Move Showcase from the main navigation to a button beside the Vault heading.

# Shared switch icon

- Enlarge and thicken the shared switch icon across Vault controls.

# Vault card backgrounds

- Reduce unselected card background opacity to 15%.

# Settings gear size during clicks

- Keep the shared gear mounted and full-sized during its click animation, while retaining the hover effect.

# Manage dialog alignment

- Align the Add button with the settings controls in the location and showcase management dialogs.

# Settings icon animation

- Keep the settings gear at its normal size while it spins.

# Shared settings icon

- Replace the shared options icon with the animated useAnimations gear across Vault and Showcases.

# Showcase handle alignment

- Align each showcase's drag handle with its card count.

# Showcase ordering

- Reorder showcases and their cards directly with drag handles; remove the separate Manage cards menu.

# Tooltip visibility

- Centralized tooltip visibility so tooltips only appear while the mouse hovers over their controls.

# Showcase sharing controls

- Align the sharing lock switch with the Copy button.

- Reduced the showcase switch size and aligned its colored tooltip with the moving knob.

- Use the original Uiverse showcase switch and align it with the dialog title.

- Updated showcase sharing with a lock switch and persistent link when copying is disabled.

- Simplify the sharing dialog with a status-colored lock control and an inline copy button.
- Replace existing long sharing links with eight-character alphanumeric tokens and reject old links.

# Showcase card count

- Use a lighter text color for the card count beside the showcase name.

# Showcase vault picker

- Match the label vault picker with card images, sorting, and select all while retaining showcase selections.

# Showcase settings button

- Make the settings button circular and center its icon.

# Showcase settings icon

- Restore the settings button background and use pink for its background and icon accents.

# Showcase layout and menus

- Align the showcase count, move Add cards beside settings, and remove the All showcases menu item.
- Dismiss showcase settings on outside clicks and size showcase cards for two responsive rows.

- Move Showcase settings and card management into each showcase, and fit its cards into a compact responsive grid.

- Use Showcase and Vault consistently across the interface and related error messages.

- Prevent field help from appearing automatically when collection dialogs open, and improve shared tooltip keyboard, touch, and dismissal behavior.

- Showcase collection pages now have their own URLs, with readable share paths and English-letter-and-number names for new collections. Existing share links remain valid.

- Rename the Collections page to Showcase and move its route to /showcase.

- Make collection dialogs compact and reusable, add field help, and distinguish private and public sharing badges.

- Align collection cards by reserving a description row and shorten the Create button label.

- Fit the Collections overview to two responsive rows and place sorting before search.

- Redesign Collections with card covers, search, sorting, sharing status, and quick actions.

- Rename the navigation links to Vault and Showcase and keep menu labels on one line.

- Add a Collections page between My Vault and Labels with private-by-default sharing, preview, and revocable links.

- Reorder item information from certificate and set details through card attributes and condition.

- Add catalog suggestions to matching fields when editing Vault card details.

- Add the Benri Lab Glitter effect over the home page artwork.

- Remove the scanner grid and shade its original dots by their distance from the scan line.

- Use the original LottieFiles scanner animation for card identification.

- Add a red scanning effect during card identification and animate both image removal controls.

- Place the animated red close control across the Add Card image preview corner.

- Position the Vault card image switch across the photo panel’s right border.

- Replace the print queue clear button with an animated corner trash button.

- Align the Labels page action buttons across both panels and keep the print note with the right-hand actions.

- Add animated Pac-Man sheet pagination, retaining the original scroll mode as a configurable fallback.

- Use regular body weight for the certificate numbers field label.

- Refresh the empty print queue text and align its initial height with Add certificates.

- Move the back-to-top rocket above the notification stack and return it as notifications disappear.

- Keep the Labels sheet heading stable and mask the block smoothly during scrolling.

- Clip the whole Labels sheet block at its sticky rounded heading while scrolling.

- Restore rounded Labels heading corners and clip list rows as they scroll behind the sticky heading.

- Keep the Labels heading opaque while scrolling, align sheet controls and move operation messages to toast notifications.

- Fit each sheet preview and its close button within the viewport, with paired front and back pages when scrolling through multiple sheets.

- Apply the shared scale animation to the Vault image preview close button.

- Animate corner close buttons with a scale interaction.

- Open View Cert from the Vault card image in a new tab.

- Fix certificate share hover colors and remove the white rings around social icons.

- Invert certificate social share icons and animate each platform color rising on focus and receding on blur.

- Reduce the Certificate Verification background image opacity to 20%.

- Stack the Vault image preview switch below the close button along the right edge.

- Fit the Vault image preview around the card and align its switch and close controls across the top edge.

- Give shared switch and options buttons red backgrounds with white icons.

- Inset the Vault card image preview from the viewport and place its close button across the top-right corner.

- Use the shared red close button in the Vault card image preview.

- Play shared switch and options icon animations on activation and enlarge the options icon.

- Use shared red animated switch and options icons throughout Vault controls.

- Align Personal details labels with their values by removing empty status spacing.

- Align shared tooltip icons with field labels across Add Card and Vault.

- Add reusable field guidance tooltips to card and private vault editing.

- Add field guidance tooltips to Add Card, preserving the existing card-reading review warning.

- Add a reusable informational tooltip with the existing bounce and rotation animations, a gray trigger, and red hover styling.

- Keep the Finish field fixed in size when entering a custom pattern.

- Make nested dropdown interaction, red branch styling, and typography a reusable shared standard.

- Show the selected Finish category beside the custom pattern input.

- Clarify nested Finish choices with smaller muted text and red branch lines, and preserve the Unknown selection.

- Expand Finish patterns inside the existing dropdown instead of a separate side menu.

- Keep Finish categories open while selecting nested foil patterns, isolate custom values, and remove the stray test value.

- Add a shared-style Finish selector with nested foil patterns and in-place custom entry in Vault card editing.

# Changelog

## 2026-11-24 - Simplify Energy choices
- Offer only complete Energy kind and type combinations while retaining existing incomplete values.

## 2026-11-24 - Adapt Vault classification fields
- Show classification choices relevant to the selected category, combine Energy kind and type into one choice, and give Card name and Finish full-width rows.

## 2026-11-24 - Highlight filled Vault edit fields
- Match filled card and private detail fields to the Add Card form background.

## 2026-11-24 - Streamline Vault card editing
- Compact the card editor, remove its explanatory text and language inputs, and match classification choices to the identification review.

## 2026-11-24 - Compact private vault editor
- Remove the privacy note, reduce field spacing, and show two lines in Notes initially.

## 2026-11-24 - Highlight Vault filter groups
- Use the brand red divider between storage location and collection filters.

## 2026-11-24 - Align collection creation wording
- Use Create for new collection suggestions.

## 2026-11-24 - Separate management entries
- Give storage and collection management entries rounded individual surfaces with gaps that reveal the background.

## 2026-11-24 - Allow new collections while editing cards
- Turn typed collection names into selectable chips and create them when card details are saved; center the Vault card options icon.

## 2026-11-24 - Correct generated skeleton shapes
- Remove native control borders and live badge colors from generated skeletons, and render rounded image placeholders throughout the app.

## 2026-11-24 - Refine loading layouts
- Generate reusable loading layouts from rendered page structure without retaining displayed values, align first-visit placeholders, and add sheet preview skeletons.

## 2026-11-24 - Organize cards into collections
- Add private collections with multi-select card membership, shared Vault filtering, and collection management alongside storage locations.

## 2026-11-24 - Align page loading placeholders
- Align Home, My Vault, import, billing, and certificate loading layouts with their pages, and show skeletons while Gemini usage loads.

## 2026-11-24 - Match navigation loading skeleton
- Match the loading header to the navigation links, account control, and responsive menu button.

## 2026-11-24 - Standardize dropdown text
- Use the 16px body size and normal weight for dropdown options.

## 2026-11-24 - Size shared notifications
- Reduce the shared toast width to 320px, with 16px viewport clearance on smaller screens.

## 2026-11-24 - Align card identification guidance
- Place the identification guidance beside its action, aligning the button with Add card and giving the photo areas more space.

## 2026-11-24 - Restore home hero title
- Restore the original responsive home hero title sizes as shared typography tokens.

## 2026-11-24 - Standardize typography
- Add shared typography sizes for page titles, section titles, subheadings, body text, descriptions, and small supporting text. Apply the scale to shared headings, forms, and card review.

## 2026-11-24 - Refine card reading review
- Highlight populated reading rows on hover and style catalog suggestions to match the review dialog.

## 2026-11-24 - Hide reading confidence scores
- Remove confidence percentages and unscored labels from the card reading review.

## 2026-11-24 - Align card reading and standardize dropdown menus
- Align review values and controls, position the close button on the corner, and show up to eight dropdown options before scrolling.

## 2026-11-24 - Add card reading dialog background
- Add a subtle maple illustration anchored to the top right of the card reading dialog.

## 2026-11-24 - Simplify card reading review
- List photo details in order and use shared controls for the dialog and mutually exclusive card classifications.

## 2026-11-24 - Refine card details information icon
- Reduce the information icon size and add the card review icon’s rotating red hover effect.

## 2026-11-24 - Keep Add Card buttons on one line
- Rename the save action to Add card and size both action buttons to their longest labels.

## 2026-11-24 - Refine card review tooltip
- Use a neutral review message and a smaller yellow information icon with inverted hover colors.

## 2026-11-24 - Clarify Add Card action states
- Align the existing card actions to the right and keep their dimensions stable while analyzing, saving, and retrying.
- Preserve the form and retry only failed photo uploads after a saved card.

## 2026-11-24 - Highlight uncertain card readings
- Mark AI-flagged fields with a yellow border and an accessible red review tooltip.

## 2026-11-24 - Simplify LINE share icon
- Keep the LINE lettering centered inside the circular share icon and match its border weight to Facebook.

## 2026-11-24 - Fill social sharing buttons
- Enlarge the circular social logos to fill their buttons and use black tooltip text.

## 2026-11-24 - Update certificate social icons
- Refresh LINE, Facebook, and X share icons and their brand hover colors; invert the More button on hover and focus like Copy.

## 2026-11-24 - Adjust share tooltip colors
- Invert the share tooltips and restore the copy-link button hover colors.

## 2026-11-24 - Refine certificate sharing icons
- Use outlined sharing icons with platform-colored hover states and animated tooltips.

## 2026-11-24 - Update certificate share menu
- Replace the certificate share dialog with an app-themed expandable share menu, retaining its existing destinations.

## 2026-11-24 - Refine certificate share buttons
- Add app-styled share tooltips, authentic platform logos, and a red copy-link hover state.

## 2026-11-24 - Unify dialog close controls
- Use the shared red corner close control and compact labeled sharing icons in the certificate dialog.

## 2026-11-24 - Update certificate action icons
- Use matching regular-weight download and share icons on certificate actions.

## 2026-11-24 - Add certificate sharing destinations
- Offer LINE, Facebook, X, and supported device sharing from the certificate share dialog.

## 2026-11-24 - Refine certificate sharing
- Tighten certificate action spacing and show sharing details in the shared app dialog before copying or sharing the link.

## 2026-11-24 - Save and share certificates
- Add PNG export of the public certificate details and a direct sharing action.

## 2026-11-24 - Refine Cert dice motion
- Keep the dice still at rest, rock them on hover, and spin once on activation.

## 2026-11-24 - Animate the Cert dice button
- Use the with icons dice design and motion on the Cert generator button, following the existing button color and reduced-motion preference.

## 2026-11-24 - Improve content-driven layouts
- Align usage date filters and reserve button clearance, constrain calendar size, allow form rows and card content to grow without overlap, and reserve inline editing status space.

## 2026-11-24 - Unify empty-field guidance
- Apply one shared placeholder color to empty inputs, choices, dates, and profile guidance across the app.

## 2026-11-24 - Soften location dialog background
- Reduce the koi illustration to 20% visibility in location management dialogs.

## 2026-11-24 - Soften private vault placeholders
- Match empty acquisition and date prompts to the other placeholder text.

## 2026-11-24 - Reorder locations
- Drag or use the keyboard to reorder locations, with a red drop indicator and saved account order.

## 2026-11-24 - Add location management background
- Use a softened koi illustration across all location management views, scaled and anchored to the bottom right.

## 2026-11-24 - Share content-sized dialog spacing
- Reserve button clearance once in content dialogs and hide empty status messages, including in location management.

## 2026-11-24 - Fit the location list to its contents
- Show up to four complete locations and scroll additional locations within the list.

## 2026-11-24 - Balance manage cards footer spacing
- Remove duplicated bottom padding while retaining clearance for button effects.

## 2026-11-24 - Keep scrolling inside the card list
- Fit the Manage cards dialog around its contents and confine scrolling to its card list.

## 2026-11-24 - Fit five cards in vault pickers
- Size both card picker lists to show five complete rows on opening while keeping their actions close below.

## 2026-11-24 - Apply shared button clearance across the app
- Reserve shared space for button effects in existing dialogs, scrolling content, and the sign-in footer; document the requirement for future controls.

## 2026-11-24 - Share popup placement
- Reuse viewport-aware dropdown placement for location, card, and account menus, flipping upward when space below is limited.

## 2026-11-24 - Preserve button visibility in scrollable areas
- Provide shared clearance for button effects and apply it to the location dialog so its buttons are not clipped.

## 2026-11-24 - Refine vault label picker controls
- Use the location dialog close button and right-align Add selected in the vault label picker.

## 2026-11-24 - Use Lucide settings icon
- Replace the location menu gear symbol with the Lucide Settings icon.

## 2026-11-24 - Shorten location menu action
- Rename the location management action to Manage and add a gear symbol.

## 2026-11-24 - Reposition location dialog controls
- Place the add button beside the heading and the close button on the upper-right corner.

## 2026-11-24 - Allow custom card games
- Keep and save typed Card game values when they are not in the suggestions.

## 2026-11-24 - Refine location dialog controls
- Shorten the add button label and move the close button to the upper-left corner.

## 2026-11-24 - Resume editing at the end
- Place the cursor at the end when entering text fields, including editable catalog selections.

## 2026-11-24 - Refine location choices
- Animate the selection reveal, outline choices in red, and simplify the position labels.

## 2026-11-24 - Style location choices
- Give location deletion radio choices a red gradient inspired by the selected Uiverse design.

## 2026-11-24 - Keep storage location suggestions open
- Limit Add Card outside-click handling to its own page so Vault location suggestions remain available while editing.

## 2026-11-24 - Private storage locations
- Add private storage locations and positions, location filtering, and shared location management.

## 2026-11-24 - Show complete images at once
- Keep the shared image loading effect visible until the image is fully loaded and decoded, then show it immediately.

## 2026-11-24 - Image loading glow
- Add a medium red outer glow around image loading placeholders.

## 2026-11-24 - Shared image loading effect
- Add a red and white animated placeholder for loading images while preserving existing image prefetching and fallbacks.

## 2026-11-23 - Clear card game with photo reading
- Clear the selected card game along with the identified details when the front photo is removed or replaced, unless it was edited after the reading.

## 2026-11-23 - Rotate Gemini keys for every attempt
- Advance the shared key rotation for every Gemini call, including retries and failovers, and limit each request to the configured key count.


## 2026-11-23 - Gemini usage and shared key rotation
- Rotate configured Gemini keys across requests using an atomic D1 counter, and record each attempt and available token usage without storing keys.
- Add an administrator-only usage page with date filters and key-level totals.


## 2026-11-23 - Compact condition menu

- Reduce condition menu row spacing and limit its height while keeping automatic placement and scrolling.

## 2026-11-23 - Keep dropdown menus visible

- Open shared dropdowns toward available viewport space and scroll long menus; enable automatic placement for searchable card fields.

## 2026-11-23 - Restore filled field styling

- Restore gray backgrounds for filled Add Card fields and use the shared dropdown for condition selection.

## 2026-11-23 - Identify card game in Add Card

- Start Card game empty, allow searchable selection, and fill Pokémon TCG from a supported image reading.

## 2026-11-23 - Match card suggestion menus

- Reuse the app's shared dropdown styles for Add Card suggestions, including typography, spacing, and selected marks.

## 2026-11-23 - Refine Add Card selectors

- Add a clear button to editable card fields and use a paired up/down dropdown indicator with rounded controls.

## 2026-11-23 - Use Creatable card inputs

- Use React Select's Creatable control for Add Card catalog fields while retaining examples, manual entry, filtering, and image-reading integration.

## 2026-11-23 - Connect Pokémon intake fields

- Arrange Add Card details in seven rows and select Pokémon as the card game.
- Offer editable, related catalog suggestions while retaining manually entered values and warning when no matching record is found.
- Derive label language and store the illustrator behind the scenes; protect chosen game and language during Gemini identification.
- Reduce the opacity of example text in Add Card fields.

## 2026-11-23 - Improve profile description editing space

- Size profile description fields relative to their text so two lines fit above the character count.

## 2026-11-23 - Limit profile descriptions

- Show a live character count inside the Short bio and Collection goal fields and limit each to 200 characters.

## 2026-11-23 - Update ongoing toast notifications

- Keep related operation updates in the same toast, hold progress messages until completion, and fade results over six seconds.

## 2026-11-23 - Adjust selected vault card artwork

- Keep card text unchanged when selected and increase selected background artwork opacity to 80%.

## 2026-11-23 - Refine selected vault cards

- Show the selected card's background artwork at 60% opacity instead of a red fill.

## 2026-11-23 - Continue adding cards

- Clear the Add Card form and show a success toast after saving, keeping the user on the page for the next card.

## 2026-11-23 - Keep profile photos consistent

- Prefer an uploaded full photo over a legacy Google thumbnail and require photo versions to be saved together.

- Keep the current Cert number while finding a new available number and show the result after checking.
- Show a color-coded ten-second progress bar on shared toast notifications.

## 2026-11-23 - Animate home shortcut borders

- Reveal the red outline from left to right when hovering or focusing a home shortcut.

## 2026-11-23 - Add shared toast notifications

- Add reusable success, warning, and error toasts with a shared bottom-right stack and use them for Add Card notifications.

## 2026-11-23 - Unify intake notification timing

- Fade all Add Card notification types after six seconds and clear them after ten seconds.

## 2026-11-23 - Refine card intake notifications

- Remove the unverified-record notification, use neutral card-reading wording, and stack intake notifications from the bottom.

- Reduce the Recommended badge size to keep the plan name prominent.

## 2026-11-23 - Rename Add Card route

- Move the Add Card page to /archive and remove the /register route.

- Increased spacing above billing plans and highlighted the Pro plan with a centered Recommended badge.

## 2026-11-23 - Use current link formats

- Remove support for legacy hash routes and certificate query links; certificate records use /cert/ paths.

## 2026-11-23 - Improve billing price hierarchy

- Align plan prices, emphasize the featured price, and separate plan benefits from pricing.

## 2026-11-23 - Describe the collection plans

- Add a short collection-focused description to the billing page heading.

## 2026-11-23 - Add mouse and touch photo zoom

- Zoom profile photos with the mouse wheel, pinch gestures, or keyboard while positioning them.

## 2026-11-23 - Compact billing plan preview

- Shorten the billing heading and tighten the plan layout to fit on a desktop screen.

## 2026-11-23 - Restore profile photo positioning

- Restore draggable circular photo selection, add zoom, and retain a separate full image for viewing.

## 2026-11-23 - Fit card viewers on screen

- Fit My Vault previews and certificate images within the viewport without scrolling.

## 2026-11-23 - Preserve full profile photos

- Keep the entire uploaded photo and fit it inside the profile frame and preview.

## 2026-11-23 - Add billing page preview

- Add a three-plan billing layout with example content and inactive controls, accessible from the account menu.

## 2026-11-23 - Restore falling profile petals

- Fix the clipping region so sakura petals appear inside both profile cards, and soften the shared background to 30% opacity.

## 2026-11-23 - Add a connected profile landscape

- Add a shared right-aligned sakura landscape and falling petals across the profile cards, clipped to each card.

## 2026-11-23 - Make loading skeletons a shared page convention

- Show loading placeholders for Privacy Policy and Google sign-in, and define a shared skeleton registry and convention for future pages.

## 2026-11-23 - Match loading skeletons to each page

- Give Home, Add Card, My Vault, Labels, Profile, certificate verification, and import their own responsive loading layouts.

## 2026-11-23 - Show page loading skeletons

- Show responsive skeleton placeholders while the main pages load their session and data.

## 2026-11-23 - Confirm account logout

- Improve logout hover text contrast and ask for confirmation before signing out.

## 2026-11-23 - Match date field and calendar widths

- Keep inline date fields aligned with the calendar popup width.

## 2026-11-23 - Standardize two-choice dialogs

- Center descriptions and buttons in two-choice dialogs while keeping headings left aligned.
- Use an app dialog when confirming whether to discard unsaved vault edits.

## 2026-11-23 - Show profile membership summary

- Show the number of cards and membership month in the profile identity block.

## 2026-11-23 - Align inline calendar editing

- Keep the date editor and its actions aligned without expanding the profile row.
- Share the calendar icon and choose the popup direction based on available space.

## 2026-11-23 - Edit personal details individually

- Give each profile detail its own inline editor and use a calendar icon for the collecting date.
- Swap the heading and answer colors in Personal details.

## 2026-11-23 - Center photo removal confirmation

- Center the message in the profile photo removal dialog.

## 2026-11-23 - Even profile identity spacing

- Use consistent spacing between the profile name, email, and photo guidance.

## 2026-11-23 - Shorten photo removal message

- Keep the profile photo removal confirmation concise.

## 2026-11-23 - Hide profile photo removal control

- Hide the removal control when the pointer leaves the avatar while preserving keyboard access, and center the confirmation buttons.

## 2026-11-23 - Share inline editing controls

- Make the profile name edit icon and Save/Cancel editor reusable across the app.

## 2026-11-23 - Restore profile photo cropping

- Open the photo crop editor after choosing an image instead of selecting the removal confirmation dialog.

## 2026-11-23 - Update profile name edit icon

- Use a square pen icon that turns red on hover.

## 2026-11-23 - Fix profile photo hover size

- Keep the add-photo overlay aligned to the circular profile avatar.

## 2026-11-23 - Adjust profile name editor spacing

- Match the visible spacing around the Save button when the name field is focused.

## 2026-11-23 - Simplify profile photo controls

- Add hover controls for uploading and removing profile photos, with an in-app removal confirmation.

## 2026-11-23 - Keep profile name editing on one line

- Keep name editing controls in the name row and limit display names to 20 characters, including imported account names.

## 2026-11-23 - Remove profile account block

- Remove the Account block from My profile; log out remains available in the account menu.

## 2026-11-23 - Verify deployments before delivery

- Require local deployment checks before pushing and confirmation that the pushed commit deployed successfully before reporting work complete.

## 2026-11-23 - Expand the account menu

- Add grouped account menu items and icons, with Profile and Log out connected to their existing actions.
- Reuse and document the shared half-strength red hover color.

## 2026-11-23 - Sort vault cards by Cert number

- Add ascending and descending Cert number sorting in My Vault and the label picker.

## 2026-11-23 - Share the dropdown component

- Extract the vault sorting dropdown into a reusable component and document its use for future dropdowns.

## 2026-11-23 - Refine vault sort controls

- Add light red up and down chevrons and round the sort controls in My Vault and the label picker.

## 2026-11-23 - Fix vault sort deployment test

- Handle vault sort changes through the shared dropdown event listener.

## 2026-11-23 - Restyle vault sorting menus

- Use matching custom dropdown menus in My Vault and the label picker, with a softer red hover state.

## 2026-11-23 - Sort cards in the label picker

- Add the My Vault sorting dropdown beside Select all, preserving card selections when sorting.

## 2026-11-23 - Further soften label backgrounds

- Reduce the label panel background images to 15% opacity.

## 2026-11-23 - Use scrollbars throughout the app

- Apply the slim red scrollbar style to all scrollable pages and panels.

## 2026-11-23 - Show label picker scrollbars

- Show the red scrollbar in the card selection list and label dialogs when their content overflows.

## 2026-11-23 - Soften label backgrounds

- Reduce the label panel background images to 30% opacity.

## 2026-11-23 - Align sticky label panels

- Align the sheet list heading with the certificate panel while scrolling on desktop.

## 2026-11-23 - Style page scrollbar

- Add a slim red page scrollbar and restore its visibility on the Labels page.

## 2026-11-23 - Add label page backgrounds

- Add faded mountain backgrounds to the certificate entry, sheet list, and vault selection panels.

## 2026-11-23 - Adjust vault selection heading spacing

- Bring the description closer to the heading in the label vault selection dialog.

## 2026-11-23 - Export vector label sheets

- Assemble front and back labels as SVG artwork and export vector A4 PDF pages without rasterizing the sheet.
- Center 0.10 mm cut guides on the label boundaries and leave a 2 mm clearance from the label grid.

## 2026-11-23 - Show back to top on scrollable pages

- Reuse the back-to-top button on the privacy policy and show it whenever a page has been scrolled down.

## 2026-11-23 - Strengthen copyright glow

- Use white copyright text with a stronger black glow on the login and privacy policy pages.

## 2026-11-23 - Align privacy return button

- Align Back to Login with the login page's Back to Home button.

## 2026-11-23 - Improve privacy copyright readability

- Use black text with a white glow for the privacy policy copyright.

## 2026-11-23 - Improve login copyright readability

- Use black text with a white glow for the login page copyright.

## 2026-11-23 - Rename certificate heading

- Change the public certificate page heading to Certificate Verification.

## 2026-11-23 - Restore Labels after deployments

- Load the label renderer with the application and recover once from stale deployment assets.
- Keep the error page usable and remove its red introductory line.
- Require fresh HTML and document the heading preference for new pages.

## 2026-11-23 - Raise page headings

- Move the My Vault, Labels, and My profile headings closer to the top of their pages.

## 2026-11-23 - Simplify certificate lookup heading

- Remove the DCR Card Vault label above Certificate lookup.

## 2026-11-23 - Simplify profile heading

- Remove the Your Account label above My profile.

## 2026-11-23 - Set short Vault row text colors

- Use black text with a white glow on unselected short rows and white text with a dark glow on the selected row.

## 2026-11-23 - Soften short Vault backgrounds

- Use 30% artwork opacity instead of darkening the image, preserving its colors and existing fade.

## 2026-11-23 - Improve short Vault row readability

- Add contrasting text glow to short card rows in the three-panel view.

## 2026-11-23 - Dim short Vault backgrounds

- Set short-row artwork brightness to 30% while keeping its existing fade.

## 2026-11-23 - Refresh short Vault backgrounds

- Replace the 18 short-row illustrations and fade them in from the left through 70% of the row on both white and selected red backgrounds.

## 2026-11-23 - Preserve certificate background proportions

- Scale certificate artwork proportionally from the right and reduce its opacity to 40%.

## 2026-11-23 - Link Vault photos to certificates

- Add a centered View Cert button beneath Preview on selected Vault cards.

## 2026-11-23 - Improve card image loading

- Generate small and medium card photos on demand while retaining originals for zoom and download.
- Revalidate saved card images and preload nearby Vault photos with bounded concurrency.

## 2026-11-23 - Add certificate backgrounds

- Show a paper-art certificate background matched to the card classification, with an unknown fallback.

## 2026-11-23 - Speed up selected Vault artwork

- Compress selected-card artwork and preload only the classifications present in the vault.

## 2026-11-23 - Restore selected Vault card colors

- Restore the red selected card background and white text while retaining transparent classification artwork.

## 2026-11-23 - Add card classification artwork to Vault

- Display classification backgrounds in Vault lists and selected card panels, with an unknown fallback for unclassified cards.

## 2026-11-23 - Save and review card classification

- Allow card categories and types to be reviewed, edited and saved with vault cards; leave existing cards unclassified.

## 2026-11-23 - Record card categories in Gemini readings

- Request structured Pokémon, Trainer, and Energy categories and record the returned Trainer and Energy details in identification logs.

## 2026-11-23 - Retain Pokémon types in identification logs

- Record Gemini's raw and normalized Pokémon types in the existing identification log.

## 2026-11-22 - Add Card mountain backgrounds

- Add the paired red mountain backgrounds with softened imagery and readable text surfaces.

## 2026-11-22 - Toggle vault card details

- Allow the selected card to be deselected, expanding the vault list until another card is selected.

## 2026-11-22 - Restore login copyright alignment

- Keep the copyright in its original position while the footer buttons remain right-aligned.

## 2026-11-22 - Align login footer buttons

- Align the Privacy Policy and Back to Home buttons to the right edge of the viewport.

## 2026-11-22 - Update privacy button color

- Use a red background and white text for the Privacy Policy button.

## 2026-11-22 - Style privacy navigation

- Match the Privacy Policy button to the outlined Back to Home button.

## 2026-11-22 - Adjust return button labels

- Use title case for Back to Login and Back to Home.

## 2026-11-22 - Style return navigation

- Give the login and privacy return links red outlined buttons and capitalize BACK TO HOME.

## 2026-11-22 - Remove page introductory labels

- Remove the introductory labels from Home, Add Card, My Vault, and Labels.

## 2026-11-22 - Align privacy page footer

- Match the login footer alignment and copyright text glow on the privacy page.

## 2026-11-22 - Simplify privacy navigation

- Remove the header navigation and keep a single return to login link in the privacy page footer.

## 2026-11-22 - Reposition privacy policy content

- Remove the table of contents, place the policy beside the sakura landscape, and add a return to login button.

## 2026-11-22 - Center login text

- Center the sign-in heading and description with the Google button.

## 2026-11-22 - Refine login controls and footer

- Enlarge Google sign-in and move the privacy link beside Back to Home.
- Keep the account note compact and improve copyright contrast over the background.

## 2026-11-22 - Improve the privacy policy page

- Add the animated sakura landscape and reorganize the privacy policy for easier reading.

## 2026-11-22 - Enlarge login content

- Enlarge the sign-in content and align its footer with the rest of the site.

## 2026-11-22 - Simplify the login page

- Keep the sign-in page focused on Google sign-in, account creation, and the privacy policy.

## 2026-11-22 - Animate the login landscape

- Add the selected sakura landscape with gently moving branches and drifting petals to the sign-in page.

## 2026-11-22 - Keep Add Card fields steady

- Show Cert number validation without shifting the card details form.

## 2026-11-22 - Update home hero label

- Show Secret Rare on the Crimson Peak illustration.

## 2026-11-22 - Update home hero artwork

- Replace the home illustration with the selected Crimson Peak artwork and its fictional DCR label.

## 2026-11-22 - Organize application code

- Remove unused application helpers and legacy reader code; separate Add Card markup and page styles without changing the layout.
- Correct catalog and application documentation and ignore local private key files.

## 2026-11-22 - Keep selected vault card visible

- Keep the selected card details and photo together below the header while scrolling the vault list on desktop.

## 2026-11-22 - Translate rocket button label

- Display TOP on the original rocket artwork.

## 2026-11-22 - Add rocket back-to-top button

- Add the TipsBlocks Rocket Return button to scroll back to the top of long pages.

## 2026-11-22 - Keep label controls visible

- Keep the certificate form and label list heading visible while scrolling through long lists.

## 2026-11-22 - Show collecting duration

- Display the number of days since the collecting start date on the profile.

## 2026-11-22 - Flip profile edit icon

- Flip the pencil icon beside the profile name horizontally.

## 2026-11-22 - Resize profile calendar

- Keep the collecting date calendar compact while retaining the existing date field width.

## 2026-11-22 - Add collector profile details and shared footer alignment

- Add collecting start date and collection goal to personal details.
- Use the shared footer alignment for standard pages, including profile.

## 2026-11-22 - Personalize collector profiles

- Move display name editing beside the profile name and add editable favorite series and short bio fields.
- Add a database migration for persistent personal details.

## 2026-11-22 - Streamline profile photo selection
- Open the file picker directly, then allow dragging the selected photo within the circular crop guide.

Times are commit times in Bangkok time (UTC+7); older entries without a time have no matching commit record.

## 2026-11-22 - Preserve full profile photos
- Keep the entire uploaded photo and its proportions in the profile preview.

## 2026-11-22 - Fit profile photo preview to image
- Size the profile photo dialog to its image while keeping it within the screen.

## 2026-11-22 - Enlarge profile photo preview
- Show the profile photo centered in a nearly full-screen preview.

## 2026-11-22 - Make personal details read-only by default
- Show the display name as text until the profile edit button is selected.

## 2026-11-22 - Refine account profile
- Limit edited display names to 12 characters and open profile photos in a preview dialog.

## 2026-11-22 - Add account profile
- Add an account menu and private profile editing for display name and photo, preserving edits on Google sign-in.

## 2026-11-22 - Adjust vault price display
- Show the purchase amount before its currency in private vault details.

## 2026-11-22 - Refine vault date picker
- Replace native month and year menus with a white calendar and selectable year and month grids.

## 2026-11-22 - Refine label vault selection
- Use aligned heart selection controls and shade cards already added to the label sheets.

## 2026-11-22 - Improve label card selection
- Show front card photos in label rows and the vault picker, add a red remove icon, and support select all with selected-row shading.

## 2026-11-22 16:33 - Record changelog times and archive research
- Add available commit times to changelog entries and retain catalog research and source packages.

## 2026-11-22 16:30 - Improve vault acquisition date
- Rename Source to Acquisition and improve the date picker with month and year selection, a white theme, adaptive placement, and disabled future dates.

## 2026-11-22 16:23 - Default vault sorting
- Show cards by newest received date by default in My Vault.

## 2026-11-22 16:21 - Clarify completed card details
- Show an English language hint, shade filled intake fields, and focus the first invalid required field when adding a card.

## 2026-11-22 16:16 - Clarify anniversary set names
- Display and save the 25th and 30th Celebration set names consistently while retaining catalog set identities.

## 2026-11-22 16:11 - Reconcile Gemini readings with catalog
- Show Gemini readings first and apply differing catalog values for matched cards while preserving user edits and printed numbers.

## 2026-11-22 16:01 - Fade intake status messages
- Keep the intake status visible for six seconds, then fade it over four seconds; restart the timer for each message.

## 2026-11-22 15:58 - Standardize card label fields
- Derive card type and language labels from the identified game and language, and recognize equivalent promo set names.

## 2026-11-22 15:49 - Verify uncertain card readings
- Leave uncertain Gemini fields blank until corroborated by the catalog, add a verified Rayquaza-EX promo, and revalidate the catalog on reload.

## 2026-11-22 15:35 - Recover missing card details
- Fill the illustrator from Gemini and use corroborated catalog evidence to suggest missing intake details while preserving printed numbers and user edits.

## 2026-11-22 15:26 - Keep card intake stable after reading
- Show intake status messages without moving the card form or image fields.

## 2026-11-22 15:24 - Fit the add-card page
- Reduce image upload and form height on desktop to fit the intake page more comfortably within the screen.

## 2026-11-22 15:21 - Simplify card intake
- Remove the Notes field from the add-card form.

## 2026-11-22 15:19 - Clearer label text spacing
- Reserve a 2 mm gap between left and right label text, abbreviating long lines as needed.

## 2026-11-22 15:18 - Dismiss vault card options
- Close the vault card options menu when clicking elsewhere on the page.

## 2026-11-22 15:16 - Fit long label text
- Abbreviate words from the end of an overlong label line until it fits, while retaining the original card details.

## 2026-11-22 15:14 - Quick card deletion
- Move card deletion to the vault card options menu and keep the confirmation dialog.

## 2026-11-22 15:11 - Review label details from card readings
- Ask Gemini for card type, language label and series, allow review and editing, and save the fields for label printing.

## 2026-11-22 15:02 - Label card type and series
- Show card type and series in label details and print year, type, language and series using approved fit abbreviations.

## 2026-11-22 14:50 - Card year on labels
- Print the recorded card year and remove the separate year / series display and profile requirement.

## 2026-11-22 14:47 - Promotional card rarity
- Fill Promo for promotional card readings and record intake-form values in identification diagnostics.

## 2026-11-22 14:43 - Read-only label details
- Show the card year separately from the verified label year / series and make label details read-only.

## 2026-11-22 14:39 - Compact label workspace
- Arrange certificate entry and the sheet list in side-by-side columns on larger screens, with unobtrusive scrolling.

## 2026-11-22 14:36 - Label sheet workspace
- Add certificate range lookup and multi-select vault cards to a single-page label workspace, with optional previews and multi-sheet PDF download.

## 2026-11-22 14:25 - More prominent navigation logo
- Enlarge the DCR logo beside the full registry name.

## 2026-11-22 14:22 - Full registry name
- Show Distinguished Card Registry beside the navigation logo.

## 2026-11-22 14:19 - Clear search visibility
- Show search clear buttons only when their fields contain text.

## 2026-11-22 14:17 - Clear search
- Add clear buttons to vault and certificate searches, restoring vault cards and clearing certificate results immediately.

## 2026-11-22 14:12 - Vault test fixture
- Support date picker initialization in the vault selection test.

## 2026-11-22 14:10 - Vault sort filter width
- Left-align sort labels and size the filter to its longest option.

## 2026-11-22 14:09 - Received date calendar
- Add an English date picker matching the Flowbite-style calendar and the field width.

## 2026-11-22 14:05 - Vault sort text
- Fit and center the sort filter labels.

## 2026-11-22 14:01 - Private vault details and sorting
- Add purchase currency, source, seller and received date; preserve previous private details.
- Sort vault cards by name, purchase price grouped by currency, or received date.

## 2026-11-22 13:46 - Certificate search input
- Pad numeric vault certificate searches to eight digits and restrict home certificate input to numbers.

## 2026-11-22 13:23 - Vault empty search results
- Show the no-results message across the full vault layout and hide stale card details.

## 2026-11-22 13:19 - Vault search bar
- Place the status filter before a home-style search bar with a Search button.

## 2026-11-22 13:14 - Edit certificate numbers
- Allow vault owners to change a card's Cert number, with validation and global duplicate protection.

## 2026-11-22 13:03 - Vault detail views
- Switch between card and private details and edit each separately.

## 2026-11-22 12:56 - Vault photo hover controls
- Hide photo controls when the pointer leaves while preserving keyboard access.

## 2026-11-22 12:52 - Vault photo fit
- Fill the padded photo panel and keep the entire card image visible.

## 2026-11-22 12:52 - Vault photo panel sizing
- Keep the photo panel tied to the selected card details height, including shorter records.

## 2026-11-22 12:50 - Vault photo controls
- Reveal photo controls on hover and match the photo panel height to the details panel.

## 2026-11-22 12:47 - Vault card photo viewer
- Flip between card sides in the vault and preview, with certificate-style magnification.

## 2026-11-22 12:42 - Compact vault details
- Remove the redundant print link and reduce spacing between item information rows.

## 2026-11-22 12:39 - Vault page height
- Align the vault footer with Home and Add Card and scroll only when content exceeds the viewport.

## 2026-11-22 12:34 - Vault selection clarity
- Simplify the card details panel and highlight the selected card in red.

## 2026-11-22 12:30 - Card deletion confirmation
- Show a branded confirmation dialog before deleting a vault card.

## 2026-11-22 12:27 - Three-column vault
- Separate the card list, certificate details, and card photo into equal desktop columns.

## 2026-11-22 12:23 - Vault card selection
- Switch selected vault cards in place while keeping the vault URL unchanged.

## 2026-11-22 12:20 - Vault card management
- Show certificate information in a wider vault detail panel, with owner-only editing and card deletion that releases its certificate number.

## 2026-11-22 11:23 - Card photo preview sizing
- Fit the complete photo within the preview popup without a scrollbar.

## 2026-11-22 11:13 - Card photo preview
- Add a full-size popup preview for both selected card photos.

## 2026-11-22 11:10 - Card photo remove button
- Enlarge the remove button on front and back photo previews.

## 2026-11-22 11:08 - Card identification guidance
- Refresh the card identification guidance with a shorter, more inviting message.

## 2026-11-22 11:06 - Card intake screen space
- Expand the intake panels to fill available screen height and distribute the form rows evenly.

## 2026-11-22 11:02 - Home footer alignment
- Match the home footer position to the register page on desktop.

## 2026-11-22 11:00 - Notes field spacing
- Align the optional Notes field and preserve consistent spacing as it is resized.

## 2026-11-22 10:58 - Compact card intake
- Reduce desktop form spacing so the intake page and footer fit more comfortably on screen.

## 2026-11-22 10:57 - Browser tab icon
- Show the DCR logo in the browser tab.

## 2026-11-22 10:54 - Card intake details
- Expand card image previews and require core card details; add optional artist and private notes with Vault editing.

## 2026-11-22 10:48 - Certificate label codes
- Link each label QR to its public certificate and keep both barcodes tied to the saved Cert number.

## 2026-11-22 10:46 - Remove old intake route
- Remove the unused /search redirect now that card intake uses /register.

## 2026-11-22 10:44 - Register page
- Rename the Add Card URL to /register, preserve old links, and reduce desktop vertical spacing.

## 2026-11-22 10:40 - Condition grade guidance
- Show PSA grade equivalents in the Add Card condition selector while retaining the existing saved condition.

## 2026-11-22 10:36 - Add Card section headings
- Remove the numbered badges from the card image and details sections.

## 2026-11-22 10:34 - Card photo uploads
- Refresh the front and back photo dropzones with larger previews and an on-image remove control.

## 2026-11-22 10:23 - Card details form layout
- Give the card name a full row and place the certificate number beside condition with consistent row spacing.

## 2026-11-22 10:18 - Add Card page layout
- Reduce vertical spacing and keep the footer at the bottom when the form fits on screen.

## 2026-11-22 10:16 - Home shortcuts
- Link home feature cards to Add Card, My Vault, and Labels with new icons, and align the slimmer search bar with the cards.

## 2026-11-22 10:09 - Home search and feature cards
- Compact the certificate search, clarify its instructions, and frame the three home features.

## 2026-11-22 10:04 - Certificate search placeholder
- Match the certificate search placeholder text and typography to the reference.

## 2026-11-22 10:04 - Home page layout
- Update the home page with feature icons and a full-height layout that places the footer at the bottom.

## 2026-11-22 09:54 - Responsive home headline
- Scale the home headline to its available width so each phrase fits on its own line.

## 2026-11-22 09:52 - Home page messaging
- Refresh the home page headline and description, and remove the redundant brand label.

## 2026-11-22 09:46 - Red navigation bar
- Use a red navigation bar with white text and a larger DCR brand.

## 2026-11-22 09:45 - Global Source Serif 4 font
- Use the self-hosted Source Serif 4 font throughout the app and privacy policy.

## 2026-11-22 09:42 - Global Playfair Display font
- Use the self-hosted Playfair Display font throughout the app and privacy policy.

## 2026-11-22 09:35 - Larger website text
- Increase text sizes throughout the app and privacy policy for better readability.

## 2026-11-22 09:28 - Global Instrument Serif font
- Use the self-hosted Instrument Serif font throughout the app and privacy policy.

## 2026-11-22 09:23 - Certificate viewer image size
- Enlarge the viewer image and reduce the footer text size to make better use of the screen.

## 2026-11-22 09:23 - Production site address
- Deploy the site to dcrcards.pages.dev and retain the existing project for image authorization and older links.

## 2026-11-22 09:17 - Certificate viewer copyright text
- Complete the DCR attribution and copyright text below certificate images.

## 2026-11-22 09:14 - Certificate viewer home link
- Replace the viewer instruction with a linked DCR Card Vault attribution.

## 2026-11-22 09:11 - Stable certificate viewer layout
- Keep the viewer controls, thumbnails, and text in place when switching between images of different sizes.

## 2026-11-22 09:09 - Larger certificate images
- Scale certificate viewer images to use the available screen height while preserving their proportions.

## 2026-11-22 09:07 - Certificate download filenames
- Name downloaded images using the certificate number and selected side.

## 2026-11-22 09:04 - Certificate image download
- Add a download button for the selected image in the certificate viewer.

## 2026-11-22 09:02 - Certificate brand and year order
- Place Brand/Title before Year in certificate information.

## 2026-11-22 09:02 - Certificate field order
- Place Card Name before Set Name in certificate information.

## 2026-11-22 08:54 - Certificate information formatting
- Place Language last and use title case for item labels while keeping values uppercase.

## 2026-11-22 08:51 - Uppercase certificate information
- Display all item information in uppercase on certificate records.

## 2026-11-22 08:50 - Certificate information
- Show the saved condition, full language name, and Brand/Title on certificate records while preserving printed collector numbers.

## 2026-11-22 08:49 - Login page redesign
- Refresh the login page with the Discovery artwork, gentle motion, and clearer sign-in copy.

## 2026-11-22 08:46 - Illustrated login concepts
- Add five animated login previews with newly generated collector-themed imagery.

## 2026-11-22 08:42 - Login design concepts
- Add five standalone login design previews for review, with the existing Google sign-in represented as a mockup.

## 2026-11-22 08:32 - Certificate URLs
- Use /cert/<number> links for certificate searches while keeping existing verify links working.

## 2026-11-22 08:28 - Clean page URLs
- Use clean paths throughout the app and preserve existing hash links.

## 2026-11-22 08:25 - Certificate page cleanup
- Remove the redundant record found badge from certificate details.

## 2026-11-22 08:22 - Certificate detail page
- Show a searchable certificate record with card information, uploaded photos or a labeled catalog reference, and an enlarged image viewer.

## 2026-11-22 02:25 - Vault reference images
- Show matched catalog reference images in My Vault, falling back to the saved front photo when a reference is unavailable.
- Publish the local image index's public source URLs; image files remain in the local library and the source hosts serve them on demand.

## 2026-11-22 02:15 - On-demand card reading details
- Keep identification results available from the Card details information button without opening a dialog automatically.
- Disable and gray out identification while reading and show errors inline.

## 2026-11-22 01:52 - Prevent conflicting candidate selection
- Reject catalog candidates that conflict with the printed reading instead of combining their identities.
- Keep card saving independent of label layout and retain a failed save outcome when a retry succeeds.

## 2026-11-22 01:51 - Card evidence enrichment
- Add sourced Thai Charizard HP and illustrator and Japanese promo release year for review.

## 2026-11-22 01:49 - Metadata evidence validation
- Validate field evidence records and report catalog coverage per set in addition to language.

## 2026-11-22 01:47 - Card metadata audit and workflow
- Add a reproducible catalog coverage audit, field-level evidence examples, and an identification-to-form guide.

## 2026-11-22 01:21 - Preserve imported card images
- Add pinned image importers and preserve verified external images across catalog refreshes.

## 2026-11-22 01:25 - Clear outdated photo readings
- Clear unchanged identification values when the front photo changes, preserving user edits for review.
- Preserve manually edited values during a new reading and reject candidates that conflict with those values.
- Keep unresolved photo identities from being silently reattached through typed-card lookup.
- Prevent stale searches and cross-language suggestions from attaching an unrelated printing.
- Show and allow review of printed-language catalog candidates, preserving the printed collector number.
- Require verified printed-code evidence before automatically matching a catalog set ID.
- Use reviewed English set names for supported non-English releases.
- Offer number-and-language candidates for review when a printed name is missing or differs.
- Keep promo markers separate from rarity and include server reader tests in CI.
- Record owner-scoped identification diagnostics and schedule deletion of expired records.
- Store identification status and field provenance with new and imported cards.
- Preserve saved card fields when enriching label metadata and avoid relinking unresolved identifications.

## 2026-11-22 01:08 - Front photo review notice
- Warn when card details remain after the front photo changes.


## 2026-11-22 01:06 - Promo number matching
- Interpret an alphanumeric collector suffix as a promo set code rather than a numeric set count.


## 2026-11-22 01:03 - Card identification safeguards
- Avoid silently filling unverified set, year, and rarity values; flag conflicting anniversary readings for review.
- Retry catalog loading after a failure and invalidate the previous photo identity when the front image changes.


## 2026-11-22 00:21 - Expand multilingual set reference
- Add sourced set-name and identifier snapshots across 15 languages, additional Japanese references, and the Thai MA6 example.


## 2026-11-22 00:12 - Set code research reference
- Add a multilingual set inventory, pinned English abbreviation source, and guidance distinguishing printed marks, catalog IDs, and promo identifiers.

## 2026-11-21 20:54 - Preserve card reading values
- Fill available English set and year readings even when the printed-language catalog has no match; mark unmatched readings for review.
- Distinguish an unavailable catalog from a missing record and show the English set reading in the identification dialog.

## 2026-11-21 20:50 - Restore application startup
- Reuse the shared language check in card identification to avoid invalid JavaScript syntax that prevented the entire app from loading.
- Add a JavaScript syntax regression test for the card identification page and run application tests before deployment.

## 2026-11-21 20:46 - Printed card identity review
- Read printed collector numbers, set codes, symbols, stamps and copyright separately before suggesting a printing.
- Match the original-language catalog by set and collector number, check known denominators and conflicting card details, and keep unverified English counterparts out of the form.
- Show the original collector number and make missing catalog matches and unverified translations clear during intake.

## 2026-11-21 07:59 - Localized card matching and automatic rarity
- Fail over across configured Gemini keys on non-quota key, configuration, timeout, network, and upstream errors; keep quota/rate-limit responses terminal.
- Keep the existing single Gemini key as a final fallback when a multi-key pool is configured.
- Read the full visible card with an English Gemini prompt, including attack/ability effects, printed text, regulation mark, and per-field confidence.
- Match the printed-language catalog record and metadata first, map it to English label data, auto-fill only a unique high-confidence identity, and show source-language images for review choices.
- Fill the read-only rarity field from the selected English card record or reviewed uniform set default; keep unknown rarity blank.

## 2026-11-21 06:55 - Cloudflare fetch redirect compatibility
- Use Cloudflare Workers-supported manual redirects for Gemini, Oracle OCR, and Oracle media requests; upstream redirects are not followed.
- Cover the supported redirect mode in the card-identification regression test.

## 2026-11-21 06:45 - Gemini network failure fallback
- Use the deployed Oracle OCR pipeline when Gemini cannot be reached or returns no usable identity fields.
- Preserve safe fetch failure diagnostics (error name/code and elapsed time) without logging request data or credentials.
- Disclose the Oracle OCR fallback in Add Card and documentation.

## 2026-11-21 06:12 - Gemini transient failure recovery
- Retry Gemini once after a network error or upstream 5xx, without retrying quota, configuration, or timeout failures.
- Return a privacy-safe request reference for reading failures and log it with the failure class and upstream status for diagnosis.
- Show the short reference in the Add Card error state so a future production failure can be matched to Cloudflare logs.

## 2026-11-21 05:55 - Gemini card identification
- Replaced Oracle OCR and Gemma fallback calls in Add Card with one server-side `gemini-3.5-flash-lite` image-reading request.
- Added structured field parsing, safe quota/configuration errors, confidence-gated catalog auto-fill, and non-automatic English catalog review suggestions when an exact match is unavailable.
- Disclosed Gemini image processing in the Add Card intake flow and kept the API key out of Git and browser code.
- Kept Oracle media storage for saved card photos, removed unused OCR/Gemma Pages adapters and Workers AI binding, and documented the Gemini Pages secret requirement.

## 2026-11-20 19:32 - Oracle hostname routing
- Routed the Oracle OCR and media origins through `https://217-142-238-24.sslip.io` with a trusted hostname certificate and deployed the Pages configuration successfully.
- Added deployment validation that skips production publishing when the hostname or other required settings are missing or invalid.
- Added safe Oracle request failure codes and separated OCR availability from Gemma fallback status in the card identification response.
- Updated the Nginx origin template and rollout documentation for hostname TLS; verified the authenticated OCR pipeline against a supplied card scan through the production origin.

## 2026-11-20
- Restore the existing OCR-first Python card-identification pipeline as the Add Card primary path, call Gemma only after OCR cannot uniquely match, and route Gemma fields back through the same local catalog matcher.
- Auto-fill the English catalog record when the Python pipeline returns an exact TCGdex card ID; add a private, loopback-only Oracle OCR adapter with temporary scan cleanup and document its ARM64/PaddleOCR deployment preflight.
- Disable Gemma's default reasoning mode for card OCR, use max_completion_tokens with the prior 2048-token budget, and log finish reason, token usage, refusals, and tool calls when a response has no identity fields.
- Harden the Gemma reader to accept nested and alternate response shapes, preserve numeric identity values, recover JSON from fenced or prose-wrapped responses, and prioritize identity fields with a smaller output budget.
- Keep English catalog candidates for translated cards when their printed collector number differs from the English printing; use strong name evidence and let the user confirm the match.
- Treat a series name as broad context, not an exact set match; rank translated-card candidates by English name, observed year and rarity, and nearby collector numbers so a localized printing does not get replaced by an unrelated same-name card.
## 2026-11-19
- Give card-reading failures a clear explanation and a retry action for temporary service errors.
- Scope rarity choices to the selected set, add source-verified uniform rarity values for McDonald's collections, document the verified no-rarity sets, use the approved year/series map for existing cards, and pair non-English scans with English catalog cards even when catalog IDs differ.
- Route candidate artwork through a same-origin catalog image endpoint, add same-card English artwork fallback, and show saved front photos in My Vault without unrelated sample-card placeholders.
- Add owner-checked front/back image APIs and a private Oracle VM systemd image store; keep Node loopback-only behind the planned TLS proxy.
- Configure the Oracle VM Nginx ACME/HTTPS edge and Let's Encrypt short-lived IP certificate with automatic renewal and reload; allow only TCP 80/443 in the VCN and host firewall.
- Enable one-to-eight-digit Cert input with canonical eight-digit display, per-account availability checks, inline duplicate guidance, and a random available Cert button.
- Add live TCGdex metadata suggestions for name, set, year, and card number, and generate the compact web index from the pinned local catalog snapshot.
- Add explicit Gemma 4 front-image reading, fuzzy catalog candidate ranking, rarity intake, and a required user choice before saving card details.
- Extract the local TCGdex card-image library under `dcr-tag-70x20/catalog/card-image-library/` and keep its downloaded images and SQLite index out of Git.
- Upgrade Vite to 8.3.8, which includes the upstream security fixes, and refresh the lockfile; the Pages workflow already selects Node.js 22 for the supported runtime.
- Render label previews and A4 duplex print sheets from the approved 70 × 20 mm SVG masters, with live field updates and generated DCR test QR/Code 128 codes.
- Align the A4 sheet guide with the approved 10 × 4 portrait layout and long-edge duplex instructions.
- Replace demo credentials with Google Identity Services and automatic self-registration, server-verified sessions, and owner-scoped D1 card APIs.
- Redesign sign-in as a responsive DCR split layout and remove the global site navigation from the login screen.
- Add an explicit legacy-data import choice; retain the browser copy and omit card images.
- Add the initial D1 migration and gate automatic Pages publishing until Google OAuth and D1 deployment settings are present.
- Document account data, privacy boundaries, and Cloudflare/Google setup.
- Clarify that External/Testing sign-in can allow all Google accounts with only basic identity scopes; verified Published branding still requires domain ownership.
- Fix Pages deployment to use the root Wrangler configuration without the unsupported custom config path option.
- Fix the logout Function to import the session cookie helper from the sessions module.
- Set the Pages compatibility date to the latest date accepted by Cloudflare's UTC deployment runtime.
## 2026-11-19
- Add a GitHub Actions workflow to build and deploy the site to the existing Cloudflare Pages project.
- Document the production deployment flow and required GitHub repository secrets.
- Document the Cloudflare Pages deployment token rotation date.
# Set inventory reconciliation - 2026-11-22

- Refresh multilingual set inventories, add official Thai product search entries, and retain potentially conflicting IDs for review instead of merging them automatically.
- Add a second independent language-by-language set-list snapshot for comparison; preserve unlinked entries and source-specific identifiers.
- Add official Japanese, Korean, and additional Southeast and East Asian regional product search filters, retaining their separate scopes.
- Add a source-qualified set name and code index with separate deck-list abbreviations and verified printed-code evidence.
- Capture an additional English set-code source with its reported on-card status, preserving shared codes and unconfirmed entries.
- Index official set-mark images and sample card URLs from archived Japanese, Korean, and Traditional Chinese records and the live Thai product filters.

## 2026-11-22 - Separate profile editing
- Save profile photos independently from personal details and allow positioning photos with a circular crop guide.

- Added location card management with the shared vault picker, sorting, and location options menu.

- Add front-image drag and drop with immediate received counts, per-file completion progress, and persistent upload errors.
## 2026-11-30 - Compact code search

- Reduce the Manage Codes search field width to fit its placeholder.

- Fix Add Card dark theme text backgrounds and catalog input colors.

- Fix dark theme certificate share tooltips and inline editor colors.

## 2026-12-02 - Add wave condition badges

- Give Vault condition badges a consistent pop-up paper wave design.

## 2026-12-02 - Restore condition badges

- Restore the original red condition badges in the Vault.

## 2026-12-08 - Keep Card Filters Above Wishlist Buttons

- Keep catalog card layers within the results grid so open filter and sort menus appear above wishlist buttons, including hovered cards.

