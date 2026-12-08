# Tripfold

A personal travel fieldbook for turning family and friend itineraries into portable HTML slide decks.

The editor uses an ink-blue, warm-paper, and vermilion identity: a photographic opening spread, a fieldbook setup form, indexed days, and ruled itinerary rows. Its shell is independent of the 27 export themes. Motion stays brief and respects reduced-motion preferences. The interface supports English, Simplified Chinese, and Traditional Chinese without adding runtime dependencies.

**Live app:** <https://tchlin.github.io/tripfold/>

## Run locally

Requires Node.js 20 or later. No runtime dependencies or API keys are needed. Install the development-only test dependency before running tests or publishing:

```sh
npm ci
```

```sh
npm run dev
```

Open <http://127.0.0.1:5173>. ES modules need an HTTP server; opening the editor's `index.html` directly is not supported. Exported HTML slides can be opened directly and work offline.

```sh
npm run check
npm test
npm run build
```

## Free public hosting on GitHub Pages

The public repository is <https://github.com/tchLin/tripfold>. GitHub Pages serves the built site from the root of the `gh-pages` branch. No paid hosting plan, custom domain, backend, or API key is required.

To publish an update after pushing your source changes to `main`:

```sh
npm run deploy
```

This checks, tests, and builds the app, then creates a temporary checkout and pushes `dist/` to `gh-pages`. It preserves the branch's history and never force-pushes. GitHub Pages must be configured once to deploy from `gh-pages` at `/`. The build includes `.nojekyll`. Authentication uses your existing Git SSH/HTTPS setup.

The source repository and app are public. Each visitor's edited itinerary remains in their own browser until they download or share an export.

Tripfold retains the original `travel-now:*` browser storage keys and JSON schema version 1 for compatibility. Existing trips remain available on the same browser origin, including the renamed GitHub Pages path. Moving to a custom domain changes the origin; export a JSON backup before that move and import it on the new domain.

## Try it

1. Choose English, 简体中文, or 繁體中文 in the header. Start with a blank destination and create your trip, or explicitly open the Kyoto example.
2. Search a country or city in English or a recorded local-language alias. City suggestions show country, region, and timezone; selecting a city fills its timezone. Countries spanning multiple zones leave the timezone editable. Travelers and slide themes are set later in Trip details and Themes & styles.
3. Add an activity, enter a place keyword, and check the generated Maps search link. Confirm the name/address, then paste a direct share link in the field immediately below it.
4. Add optional opening hours from text, JSON-LD, or an HTML/JSON/text file. Choose one of 27 CC0 destination photographs, filter photographs by country/city/scene, choose an original illustration, or upload your own photo.
5. Change dates, drag activities to reorder, or use the accessible Move up/Move down buttons. Edit an activity's date to move it to another day. Delete directly from its itinerary card; **Undo last change** restores it.
6. Use **Choose a theme** or **Themes & styles** to see all 27 presets. Filter by Timeline journal, Editorial spread, Photo story, Postcards, Scrapbook, or Minimal itinerary. Themes are named for their mood and work with any destination; existing theme IDs remain supported.
7. Preview your slides and open **Export & share**.
8. Download self-contained HTML, a JSON backup, or a ZIP with both. Import the JSON to keep editing later.

The setup screen visually introduces the three main stages. On arrival, a dialog asks whether you want guidance. Accept to see a five-step guide covering details, activities, themes, preview, and export; for a new trip it waits until setup is complete. Decline or dismiss to continue on your own. The choice lasts for this tab session, and there is no Start here button. Styled dropdowns support pointer input, arrow keys, Enter, Escape, and type-to-select; editable suggestions also accept custom text. Touch selection completes on release and ignores swipes/canceled gestures, including when the input loses focus before a click.

The language preference is remembered on this device. Both Chinese interfaces include guidance, themes, menus, validation messages, dates, and export labels/instructions. User-written trip titles and notes are preserved as written. Unchanged app-provided defaults and example content follow the selected language, including older saved examples. Interface labels can switch back to English without retaining Chinese translations. JSON stores a `language` field; older files without it remain supported.

Slide pages fit their content, and six layout families change the composition: timelines, magazine lead stories, image-first cards, alternating postcards, layered scrapbook pages, and a date-column itinerary. Covers and typography differ too. Layout previews in the theme picker show these arrangements; **Preview slides** displays the selected theme with the actual trip. Images and details stack on phones.

On phones, the header exposes Export and More. More contains language, preview, cover, import, and new-trip controls. Sticky Itinerary / Themes & styles / Trip details tabs replace repeated navigation and decorative content. Days appear with the itinerary. Switching sections scrolls and focuses the requested panel; the Themes section keeps the selected theme and Preview control available.

Preview dates use a short month/day heading with weekday and year on a separate line. Cover ranges label both endpoints consistently and keep each date together when wrapping. English previews use AM/PM; Chinese previews use a 24-hour clock. New activities start at midnight (12:00 AM / 00:00), and opening an empty time picker also starts at midnight. End time stays optional; **Clear time** removes a time, and clearing start time also removes its dependent end time. Existing saved times are preserved.

## Privacy and persistence

- Changes autosave in this browser's localStorage. There is one current trip per origin; this is not cloud synchronization.
- Private notes are omitted from HTML slides. Costs are hidden unless selected in export settings.
- JSON/ZIP backups include private notes and costs. Keep these private; share the HTML with your group.
- Uploaded photos are resized locally and embedded in exports. No uploaded photos or trip data are sent to a server by the application.
- Keyword map links use the exact entered place without appending the trip country. A custom link takes priority; supported place IDs/coordinates imported with a trip can provide more precise links. Search results still require checking the place name/address. There is no live Google Places lookup.
- Opening-hours imports run locally and never execute pasted HTML. Hours retain an optional source and date checked, appear in slides, and remain editable in JSON. They are not live verified. This static app does not fetch or scrape arbitrary venue URLs.
- If storage fills, an explicit warning asks you to download a backup. Do not rely on localStorage as your only copy.
- Imported JSON accepts only known fields and supported image/link formats. Limits: 90 days, 500 activities, 25 MB per JSON file. Activity times must fall within the same day.

## Source layout

- `app/app.js`: browser editor, dialogs, autosave, import/export interactions.
- `app/trip.js`: versioned trip schema, validation, themes, example data, map links.
- `app/export.js`: portable slide renderer, photo embedding, ZIP generation.
- `app/styles.css`: responsive editor styles.
- `app/fieldbook.css`: fieldbook identity, opening spread, editor refinements, and responsive/reduced-motion rules; loaded after the base and guidance styles.
- `app/i18n.js`: English, Simplified Chinese, and Traditional Chinese interface strings.
- `app/dropdowns.js`: accessible styled select and suggestion menus.
- `app/guidance.js` and `app/guidance.css`: optional arrival prompt and session preference.
- `app/places.js`: exact keyword links and custom/place-ID/coordinate link precedence.
- `app/opening-hours.js` and `app/hours-view.js`: safe hours imports, validation, and rendering.
- `app/activity-art.js`: localized, filterable catalog of 180 original illustrations.
- `app/assets/`: original SVG illustrations, PNG export companions, starter photography, and favicon.
- `scripts/`: local server, static build, and GitHub Pages publishing.
- `tests/`: validation, escaping/privacy, date, pagination, theme and ZIP tests, plus DOM coverage for setup, dropdowns, guidance, languages, map editing, hours, and illustration selection. Real HTTP tests check static endpoints, all 360 illustration files, MIME types, HEAD, errors, and project subpaths. Tests bind a local loopback port. DOM tests do not replace visual browser QA.
- `DESIGN_PLAN.md`: original product design and phased scope.

## Original activity illustrations

There are 20 cozy scenes for each of Japan, Korea, US, China, France, Spain, Germany, Southeast Asia, and Europe. The picker uses original SVG assets; portable HTML/JSON exports embed their PNG companions for offline use. Arbitrary SVG uploads/imports remain disallowed. See [artwork coverage and regeneration](docs/ACTIVITY_ART.md).

## Opening-hours scope

Paste hours or import plain text, schema.org opening-hours JSON-LD, or HTML containing that JSON-LD. Multiple venue schedules are rejected to avoid importing the wrong place. Record the official source and date checked yourself; import time is not a verification date.

Automatic retrieval is a future integration: [Google Place Details](https://developers.google.com/maps/documentation/places/web-service/place-details) offers hours, subject to [billing](https://developers.google.com/maps/documentation/places/web-service/usage-and-billing) and [data policies](https://developers.google.com/maps/documentation/places/web-service/policies). Arbitrary URL scraping from a static page is limited by [browser CORS rules](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS).

## Destination photographs and licensing

The bundled library contains 27 CC0 photographs across 19 cities/regions, including Kyoto, Tokyo, Seoul, Busan, Taipei, Beijing, Shanghai, Paris, Berlin, Bangkok, Singapore, and Melbourne. Known destinations receive a matching cover when creating a trip. Cover and activity dialogs have a searchable photo library with per-image source links. Full images are up to 1,800 px; gallery thumbnails are loaded separately. Photos embed into offline HTML/JSON exports.

[Photo sources and license records](docs/PHOTO_SOURCES.md) document the per-image Commons CC0 records, photographers, archived source links, dimensions, hashes, and review date. CC0 is a public-domain dedication, not a statement that a work was never copyrighted or a blanket guarantee about depicted subjects. The former three Unsplash starter files have been replaced with audited CC0 photographs under the same filenames for saved-trip compatibility. Existing user-uploaded or embedded photos are outside this audit.

Rebuild the library with `python3 scripts/build-photo-library.py` (Python 3 and Pillow required).

## Global destination and timezone search

The bundled GeoNames snapshot contains **237,728 cities/towns and 252 country/territory records**. It uses the `cities500` extract: cities over 500 inhabitants and administrative seats, not every settlement in the world. Smaller or missing destinations can still be entered freely. Search accepts canonical and alternative names, including Chinese aliases when the source records them, and ignores accents. Identical city names are distinguished by country, administrative region, and timezone.

Opening the destination menu lists all 252 country/territory records. Typing an exact country name also lists up to 60 of its largest cities; typing a city name searches the full city index and returns up to 60 matches.

Typing loads only a matching prefix shard from this app's own host; the entire dataset is not loaded at startup and queries are not sent to a third-party geocoder. Shards are cached for the current page session. Search failure leaves manual entry available. Country choices and supported timezone identifiers are available without city downloads. A selected city fills its timezone; a country with multiple timezones does not silently choose one. Users can override it. Timezone search accepts IANA names and city names.

GeoNames data is **CC BY 4.0**, separate from the photographs' CC0 license. The UI links to the data source and license. The snapshot, scope, input hashes and attribution are in `app/data/locations/metadata.json`. Names and timezone boundaries can change. To refresh, download `cities500.zip`, `countryInfo.txt`, `admin1CodesASCII.txt`, and `timeZones.txt` from [GeoNames](https://download.geonames.org/export/dump/), then run `python3 scripts/build-location-data.py /path/to/downloads` and review the resulting changes and snapshot date.

## Next steps

Itineraries default to chronological order by local start time, with untimed activities last and equal-time activities retaining their relative order. The editor and exported slides share the same ordering. Choosing Manual order, dragging an activity, or using Move up/down preserves manual arrangement through the optional `activityOrder` JSON field. Switching back to By time resumes automatic sorting. Exported map links use the same URL resolver as the editor, including automatic searches based on an activity title when its place field is blank.

Photo selection separates uploads, built-in photos, and live place-photo search. The live search uses Wikimedia Commons directly with anonymous CORS requests; it needs no API key or backend. Results are filtered to explicitly identified CC0/public-domain JPEG, PNG, or WebP images with a long edge of at least 1600px, a short edge of at least 600px, no listed restrictions, at most 40 megapixels, and at most 20 MB. This is a limited licensed subset, not exhaustive coverage of every destination. More results continues the Commons search when available; network errors are distinguished from empty results.

Search only loads thumbnails. Selecting a result downloads the original and opens a crop preview; confirmation embeds an up-to-1800px JPEG in the trip without upscaling. Source page, author, license, retrieval time, and modification status are preserved in optional `coverPhotoCredit` / activity `photoCredit` records and JSON backups. Exported slides retain source/license links and embedded photos work offline. Replacing a photo clears its old source record. User uploads accept JPEG, PNG, and WebP up to 10 MB; the existing per-image JSON size limit remains in effect.

Multiple saved trips, authenticated group sharing, votes/comments, production place lookup, and additional slide types. See the design plan for the full roadmap. This prototype has no account system or shared cloud trip database.

### Theme palettes

The 27 slide themes cover saturated colors, dark palettes, monochrome, and soft colors across six layout families. Existing theme IDs remain compatible with saved JSON. Picker samples use “Your text here” (「輸入文字」), while actual trip content stays unchanged.

Four palettes adapt daisyUI 5.5.14 (MIT): Cyberpunk, Dracula, Synthwave, and Forest. Sources and the license are bundled in `app/vendor/daisyui/`; the license also travels with exported HTML. These are local color tokens, with no CDN or framework dependency. Preset slide and card text colors meet a 4.5:1 contrast ratio.

Theme selection has three levels: layout, color palette, and fine-tuning. Palette filters combine color family and light/vivid/dark tone. Optional `layoutId` and `customColors` (background/ink/accent, six-digit hex) are saved in the existing version-1 JSON. Older files use their preset layout. Choosing a palette preserves the layout and resets custom colors; changing layout preserves all colors. The color editor reports text contrast and can restore the preset.
