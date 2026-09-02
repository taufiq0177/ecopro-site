# Ecopro Training Centre - Kebun Abi

Bilingual (Bahasa Malaysia / English) single-page brochure site for Ecopro Training Centre,
a sustainable farming training centre in Kampung Nesam, Kangar, Perlis.

Volunteer project. The intended owner of the domain and hosting account is ETC, not Taufiq.

## What this is

One HTML file, one folder of images. No build step, no framework, no backend, no database.
Open `index.html` in a browser and it works.

```
index.html          the whole site
assets/
  gallery/          42 photographs from ETC, g01.jpg to g42.jpg, long edge 900px,
                    all lazy loaded so none of it touches the first paint budget
  farm-aerial.jpg   hero background (drone shot of the kebun), 1280px wide
  hakimi.jpg        Dr. Mahamad Hakimi
  ismail.jpg        Ismail Mahamad Hakimi
  sakiinah.jpg      Sakiinah binti Mahamad Hakimi
  logo-ecopro.png   ECOPRO wordmark (white "ECO", needs a dark background)
  icon.png          leaf mark cropped from the wordmark. Favicon and touch icon
  logo-lockup.png   round full lockup. Not loaded by the page, kept as ETC's archive copy
  og-card.jpg       1200x630 preview card shown when the link is shared on WhatsApp
```

## Page weight

Most visitors are on a phone on a rural Malaysian connection, so first paint is kept small.
Only three files load before the hero is complete: the HTML, `farm-aerial.jpg` and
`logo-ecopro.png`. The three team portraits are `loading="lazy"` and only fetch when the
visitor scrolls to them.

Current first paint is about 320 KB. If you replace the hero photo, resize it to 1280px wide
and save it at JPEG quality 74 or lower. The hero sits under a heavy dark gradient, so a
smaller file is not visible: dropping it from 1600px to 1280px changed the rendered page by
0.4 percent and nothing else.

Do not point the favicon at a full logo file. A logo with a ring of small text is an
unreadable smudge at 32 pixels, and the browser downloads it on every single page load.
`icon.png` exists for this.

### The teaser video, added 2026-08-15

`assets/video/nawaitu-teaser.mp4` is the RTM TV1 promo for the Nawaitu episode, 70 seconds,
4.8 MB. It does not touch first paint. The `<video>` carries `preload="none"`, so a visitor
who never scrolls to `#dokumentari` downloads none of it. Verified: `readyState` is 0 at the
top of the page and only becomes 4 once the section is on screen.

Three facts worth keeping, because none of them are obvious.

1. **The source is a broadcast master.** Sakiinah's Google Drive copy is 106 MB, 1920x1080,
   12 Mbps. Shipping that to a rural phone would be indefensible. It is re-encoded to 960x540
   at about 570 kbps, which holds up fine in a frame that is 348 px wide on a phone and never
   wider than 940 px on a desktop. If it is ever replaced, re-encode rather than dropping in
   whatever ETC sends:
   `ffmpeg -i in.mp4 -vf scale=960:-2:flags=lanczos -c:v libx264 -profile:v main -preset slow -crf 30 -pix_fmt yuv420p -c:a aac -b:a 80k -movflags +faststart out.mp4`
2. **Downloading from Drive needs the confirm step.** Anything over about 100 MB returns an
   HTML "Virus scan warning" page instead of the file. The real download is a second request
   to `drive.usercontent.google.com/download` carrying the `uuid` and `confirm=t` values
   parsed out of that page. A plain `curl` on the share link silently saves 2.5 KB of HTML.
3. **It is served from this site, not embedded.** That is what makes autoplay on scroll work
   at all, and it removes the Drive link as something that can break. It also means
   kebunabi.com hosts RTM material rather than pointing at it. Taufiq decided on 2026-08-15
   not to raise the question with ETC. Undoing it is one file and one section.

The full episode is a separate `#episod` band, and it can only ever be a link: `rtmklik.rtm.gov.my`
answers with `x-frame-options: SAMEORIGIN` and `content-security-policy: frame-ancestors 'self'`,
so RTM's player will not run inside another page. Do not spend an afternoon trying.

Autoplay rules, so nobody "fixes" them later. It starts muted, because no current browser
will autoplay audio and a rejected `play()` leaves a dead frame. It pauses when scrolled past,
so nobody pays for video they skipped. It plays through once rather than looping. And it does
not autoplay at all when the visitor has reduced motion or data saver turned on: those get the
poster and the normal controls. The green "Tekan untuk bunyi" button is the only honest way to
tell someone the clip has sound they have not heard yet.

## Editing the text

Malay is the real content in the HTML. English lives in a `data-en` attribute on the same tag.

```html
<h2 data-en="One farm, one cycle.">Satu kebun, satu kitaran.</h2>
```

To change the Malay, edit between the tags. To change the English, edit inside `data-en`.
Both languages sit side by side so they cannot drift apart.

This ordering is deliberate: with JavaScript switched off or broken, the page still renders
as a complete Malay site. Search engines see real text, not empty tags.

## The section menu

The header carries a menu of anchor links, added 2026-09-02. Seven of the fourteen sections, not
all of them: `Tentang`, `Kursus`, `Aktiviti`, `Kit BSF`, `Galeri`, `Kunjungan`, `Hubungi`.

Five things about it are load bearing.

1. **They are plain anchors.** With JavaScript off they still jump. The script only adds the
   underline that marks where you are.
2. **It scrolls sideways on a phone rather than folding into a hamburger.** Seven items are few
   enough that showing them beats hiding them, and a scroller needs nothing to open. The strip
   bleeds to the screen edge on purpose, so an item cut off by the edge is itself the hint that
   there is more to the right.
3. **The `Aktiviti` item is hidden exactly as its section is.** The activities section is hidden
   until a row renders, so the menu item is hidden with it by the same code. Otherwise it is a
   link that scrolls nowhere.
4. **The header is sticky, so anchors need an offset.** `--topbar-h` is measured at runtime and
   written back by script, because the height changes when the menu wraps to a second row, when
   the web font loads, and when the language toggle makes the words longer. The CSS fallback is
   the two row phone height. Measured: the target heading lands 15 to 16px below the bar at 360,
   768 and 1280.
5. **Touch targets are 44px tall, tightened to a compact row only under `@media (pointer: fine)`.**
   Gated on pointer rather than hover, because the reason for the tall row is the size of a
   fingertip.

The build refuses if a menu link points at an id that does not exist, or if the menu drops below
five links. A dead anchor is invisible otherwise: the link still looks like a link and simply
scrolls nowhere.

## Preview locally

```bash
cd ~/Projects/ecopro-site
python3 -m http.server 8899
# open http://127.0.0.1:8899/
```

## Live

**https://kebunabi.com** and **https://www.kebunabi.com**, both serving, both on a Google Trust
Services certificate issued 2026-08-03. Plain `http` 301s to `https`. Verified after launch: all
42 gallery photographs, both portraits and `og-card.jpg` return 200 on the apex; the page carries
no `noindex`, no draft banner and no GitHub Pages URLs.

Hosting is Cloudflare Pages project `kebunabi` in ETC's own Cloudflare account, deployed by direct
upload of `kebunabi-site.zip`. DNS is the Cloudflare zone for kebunabi.com in the same account.
The domain remains registered at Namecheap.

`info@kebunabi.com` forwards to `ecopronetwork@gmail.com` through Cloudflare Email Routing since
2026-08-05. See the Email Routing section below.

### What a search engine sees, fixed 2026-08-16

Until this date the site **soft 404'd**. Every address that did not exist returned the full
homepage with a `200`, which had three consequences worth spelling out, because none of them are
visible to a human visitor:

1. `/robots.txt` and `/sitemap.xml` both answered with 81 KB of HTML. A crawler asking for
   crawl rules got a web page.
2. Any invented URL looked like a real, indexable page. There is no limit on how many of those a
   crawler can try.
3. `www` and the apex both serve a `200` and **neither redirects to the other**, so they were two
   different addresses holding identical content.

The fix is four files, and `tools/build-launch-bundle.py` produces three of them:

| File | Where it comes from | What it does |
|---|---|---|
| `404.html` | a real file in the repo root, copied into `dist/` | Cloudflare Pages only returns a genuine `404` if this exists at the root of the upload. That is the whole mechanism. |
| `robots.txt` | generated from `LIVE` | allow everything, point at the sitemap |
| `sitemap.xml` | generated from `LIVE` | one `<url>`, because the site is one page |
| `<link rel="canonical">` | in `index.html` | names the apex as the real address, so `www` stops competing with it |

Two decisions inside that worth keeping:

- **The canonical tag is written as the GitHub Pages preview URL**, not as `kebunabi.com`. The
  launch script already rewrites every preview URL to the live one, so it is repointed for free and
  it cannot drift out of step with the Open Graph tags. On the preview it is self referential, which
  is also correct.
- **`sitemap.xml` takes its `lastmod` from `git log -1 --format=%cs index.html`**, and omits the
  field entirely outside a git checkout. A file modification time is not a substitute: any clone or
  copy resets it to today, and a crawler believes `lastmod`. Wrong is worse than absent.

Verified live on the deployment: an unknown path and a deep unknown path both return `404` and the
Malay error page, `robots.txt` returns `text/plain`, `sitemap.xml` returns `application/xml`.

The build script refuses to build if `404.html` is missing or empty, if the canonical tag is absent
or still on the preview URL, if any of the three files lacks the content that makes it about this
site, or if the draft banner or a preview URL reaches the 404 page. All four were tested by breaking
the inputs on purpose.

### `assets/gallery/g02.jpg` is deliberately unreferenced

`g02.jpg` is the behind-the-scenes shot of the Nawaitu filming. It was the only photograph in the
"Liputan media & TV" gallery group, and that group was removed on 2026-08-15 when the RTM material
got its own `#dokumentari` section. The file was kept rather than deleted, because it is ETC's
photograph and because the build script asserts exactly 42 photographs on disk.

So the counts differ on purpose: **42 files in `assets/gallery/`, 41 of them rendered.** If you ever
delete `g02.jpg`, change that assertion to 41 in the same commit or the build will fail.

## Current preview

<https://taufiq0177.github.io/ecopro-site/> - temporary, hosted from this repo via GitHub
Pages. It is marked `noindex` and carries a draft banner. This link gets retired once ETC
attaches their own domain.

## Before it goes live

1. Delete the `<div class="draftbar">...</div>` element near the top of `<body>`.
2. Delete the `<meta name="robots" content="noindex, nofollow">` tag in `<head>`. Leaving it
   in means Google never lists the site at all.
3. Get ETC's sign-off on the English copy and the course details. Every fact came from their
   own words, but the English wording was drafted here and has not been read back to them.
4. Repoint `og:image` and `og:url` from the GitHub Pages address to
   `https://kebunabi.com/assets/og-card.jpg` and `https://kebunabi.com/`. They must be
   absolute URLs or the WhatsApp link preview breaks.
5. Confirm auto-renew is on at Namecheap. An expired domain takes the whole site down and
   frees the name for anyone else to register.
6. Confirm the heading on the last gallery group. ETC answered on 2026-08-03: the pair is from
   an Environmental Accelerator competition they entered and did not win. They suggested
   `Competition` themselves but added "leave it empty first until I have a better word", so
   swap the heading if they come back with one. `g31` stays uncaptioned at their request.

   It briefly carried a `tbc` badge. That badge exists to stop *our* guess passing as ETC's
   word, and once they supplied `Competition` there was nothing left to flag. A visible
   "to confirm" tag on the one heading ETC actually chose reads as an unfinished site to every
   visitor, to buy an internal reminder that belongs in this list instead. **Do not tag a
   heading that came from ETC.**

## When ETC sends the missing details

Decided: the details come back to this repo and get committed here, rather than being handed
over as a file for someone to paste in. Anything still unconfirmed is tagged `class="tbc"` in
`index.html`, so filling it in is a one line edit plus a push. Keeping it in one place means
the Malay and the English cannot drift apart, and the pre-launch checklist below stays the
single source of truth for what is still outstanding.

Nothing supplied by ETC gets paraphrased or "tidied". An address, a phone number and an
opening time are facts. They go in exactly as given.

The contact block was fully confirmed on 2026-07-27 and carries no `tbc` tags. One wording
decision is worth recording, because it looks like an omission and is not: the visiting hours
list the two windows and ask for an appointment, but never say which days of the week. ETC
gave the times and said they would prefer appointments, and never named the days. Framing it
around the appointment states only what they actually said. Do not add opening days unless ETC
supplies them.

The industrial-training count is a moving number, not a fixed fact. It was 21 in ETC's Softr
copy and 25 on 2026-07-27. It appears in two places, the hero stat bar and the About
paragraph, in both languages. Change all four together or the page contradicts itself.

## Booking

ETC asked for a form rather than only a WhatsApp link. `tools/create-booking-form.gs` builds
it: paste the file into `script.new`, press Run, and it creates the form with every question,
the 2 to 20 participant limit enforced, and a bilingual confirmation message. The live URL is
printed in the execution log.

Run it from the Google account that should own the form. The form lands in the Drive of
whoever runs it, so running it as ETC means ETC owns the enquiries from day one with no
handover to remember. Running it from a helper's account and transferring ownership afterwards
also works, but the transfer has to be accepted by the recipient, and if it never is, the
helper keeps ETC's bookings indefinitely.

ETC confirmed on 2026-07-27 that they can log in to `ecopronetwork@gmail.com`, so a transfer
can be accepted. Either route is therefore safe. If a helper runs it, transfer the same day
rather than leaving it for later, because an unaccepted transfer fails silently and nobody
notices until the bookings have been arriving in the wrong Drive for months.

The form was created on 2026-07-27 and is live. `#tempah` now carries two buttons: the form as
the primary action, and the WhatsApp link beside it as the second option. Most enquiries in
Perlis still arrive over WhatsApp, so removing that button would cost bookings.

```
live   https://docs.google.com/forms/d/e/1FAIpQLSe4GlG7RgqtT9MqrEN6gm9RuCaVHHcS4JkqZ03fdifqq_uiPQ/viewform
edit   https://docs.google.com/forms/d/1taYk9pidHcj0w52h_uGIx2h2r0KjHNhFpkvWW2bIrGQ/edit
```

The form ID does not change when ownership moves, so the button keeps working through the
handover. Confirmed publicly answerable: the live URL returns the full form when fetched with
no Google session at all.

**Ownership transfer is complete.** ETC accepted on 2026-07-27 at 21:27 SGT. Verified 2026-08-02:
the Drive API reports `"owner":"ecopronetwork@gmail.com"` with role `owner`, and the form is now
listed as shared *with* `taufiq0177@gmail.com` rather than owned by it. Ecopro owns its own
bookings. The volunteer dependency this project existed to remove is gone. Nothing further is
owed by either side on the form.

Three things learned doing it, worth not rediscovering:

1. Do not use Apps Script for the transfer. `DriveApp` demands the full `auth/drive` scope,
   which is read and write access to the whole of your Drive, to move one file. The Drive
   sharing dialog needs no grant at all.
2. Add the collaborator with **Notify people unchecked**, then transfer ownership as a second
   step. Adding and transferring in one go sends two emails; this way ETC only gets the one
   that actually needs their action.
3. The Drive permissions API shows nothing useful **while a transfer is pending**: it listed
   neither the new Editor nor the pending owner, which made a working transfer look broken. It
   reports settled ownership correctly. During the pending window, read the sharing dialog
   instead, and do not conclude from API silence that the transfer failed.

If you edit the form by hand in the Forms UI, also edit `tools/create-booking-form.gs` to
match. Otherwise re-running the script produces a form that differs from the live one, which
is worse than having no script at all.

Do not embed the form in an iframe. A Google Forms embed is heavier than the entire rest of
the page and would break the first paint budget above.

## Activities

The page carries a section `#aktiviti`, "Yang akan datang" / "Coming up", between `#kursus` and
`#starter-kit`. It is the only section on the site not written as markup. A script near the end of
`index.html` renders cards from a `DATA` array, and the section carries `hidden` until at least one
card renders, so an empty list leaves the page looking exactly as it did before the section existed.

It sits outside `#kursus` on purpose. That section opens "Every course runs on the farm itself", and
activities are not always at the farm. The first one is in Langkawi.

### Where the data lives

| | |
|---|---|
| Spreadsheet | `Kebun Abi - Aktiviti`, id `1KI0Khhw8y2GgNs6KCSszxI1e8W0Szdxvnbv_1OSc81o` |
| Tab | `Aktiviti`, gid `443134133` |
| Published as | Comma separated values, **that one tab only**, auto republish on |
| Read by | `index.html`, fetched at page load |
| Owner | `taufiq0177@gmail.com`. `ecopronetwork@gmail.com` is a writer |
| Poster folder | Drive folder `1-ZIHKE2nq10RHIsp-p_lx6aHth-BN5tX`, `anyone with the link` can read |
| Rebuild from scratch | `tools/create-events-sheet.gs`, and `tools/create-poster-folder.gs` |
| Instructions for ETC | `tools/events-instructions.html` and the Malay PDF beside it |

Publishing one named tab rather than the whole document is deliberate. It means a tab added to
that file later is not automatically exposed to the internet.

**The published tab is world readable.** That is how the site reads it. Nothing private may ever
go in that file, and the Malay instruction sheet says so in as many words.

### The row shape

One row is one activity. The renderer looks columns up **by heading, not by position**, so ETC can
reorder or add a column without taking the section down.

Required means the section is refused outright without it, not that the cell must be filled.

| Field | Heading in the live sheet | Required | Notes |
|---|---|---|---|
| show | `Display on site?` | **yes** | Blank or `Ya` shows the row. Only `Tidak` hides it, without deleting it |
| title BM | `Tajuk (BM)` | **yes** | Row is skipped if the cell is blank |
| start | `Tarikh mula` | no | `YYYY-MM-DD` or `DD/MM/YYYY`. Blank means date to be announced |
| end | `Tarikh tamat` | no | Blank means a single day |
| status | `Status` | **yes** | Blank cell means `Buka`. Read loosely, see below |
| place | `Location (If not at Kebun Abi)` | no | Blank means the farm, which the rest of the page already establishes |
| note BM | `Nota (BM)` | no | Times, capacity and the reason for a postponement all live here |
| button | `Button Link (If not going to route to registration form...)` | no | Where the card's button goes. Must start with `https://`. Anything else, blank included, falls through to the form or to WhatsApp |
| title EN, note EN | `Title (EN)`, `Note (EN)` | no | Fall back to the Malay values |
| poster | `Poster (Google Drive share link from folder ...)` | no | A link to an image, never an image. See below |

### Headings are ETC's to change, and they do change

The sheet belongs to ETC and they rename its headings to whatever reads clearly to them. Every
name in the table above is the **second** name that column has had. `Papar` became
`Display on site?`, `Lokasi` became `Location (If not at Kebun Abi)`, `Pautan` became `Link` and
then `Button Link (...)`, and `Tajuk (EN)` and `Nota (EN)` became `Title (EN)` and `Note (EN)`.

`COL` in `index.html` therefore lists accepted names in **both languages**, and `norm()` strips
every bracketed description and every punctuation mark before matching, so `Display on site?`
reduces to `display on site` and `Location (If not at Kebun Abi)` to `location`.

Four rules keep that looseness from doing harm:

1. **Fields are claimed in the order `COL` lists them, and a column can only be claimed once.**
   `poster` is resolved before `pautan` on purpose: the live Poster heading contains the word
   "link", and without the ordering the two would swap, killing the poster and pointing the
   button at a Drive viewer page in one go.
2. **Exact beats loose, globally.** All fields try an exact match before any field tries a
   prefix or word match, so a bare `Note` can never take the column `Note (EN)` was going to get.
3. **A plain heading beats a described one.** A sheet holding both `Link` and `Link (old)`
   reduces to two headings reading `link`; the one with nothing stripped off is the one meant.
4. **`(BM)` and `(EN)` are read as language tags, not descriptions.** An untagged heading counts
   as the Malay one, never the English one, so `Nota (EN)` can never answer for `Nota (BM)`.

**Two failures have already come from this, both silent, both worth remembering.**

On 2026-09-02 the exact-match version dropped `Poster` when it was renamed to
`Poster (Google Drive share link)`. Every card carried on rendering and no poster ever appeared.
Nothing errored and nothing looked broken.

Later the same day ETC renamed five headings at once, `Papar` to `Display on site?` among them.
Papar is one of the three required columns, so `toRows()` returned `null` and **the entire
activities section left the live site**, menu item included. That failure is loud by design, and
it is the right way round: a hidden section is visible to anyone looking, whereas a row ETC meant
to hide going public is not.

Run `node tools/check-sheet-headings.js` to see which heading currently answers for each field on
the live sheet. It exits 1 and says so plainly when a required column is not recognised, and takes
a local CSV path to dry-run a heading row before it goes into the sheet.

### Rules the renderer applies

1. Status drives the badge, its colour and the button wording, so Malay input still produces a
   correct English badge. `Batal` renders no button at all. Status is read the way a person types
   it: blank means open, matching is on the leading word so `Ditangguh 2 minggu` still reads as
   postponed, and an unrecognised word still shows the activity rather than silently dropping
   something ETC wrote.
2. Expiry is status aware. `Buka` and `Penuh` hide themselves after `tamat`, or after `mula` when
   there is no end date. `Ditangguh` and `Batal` ignore dates, because a postponement notice stays
   useful after the original date has passed. A one-off event therefore removes itself and nobody
   has to remember to delete it.
3. Dates render as a range with the month collapsed, so "4 - 6 September 2026", not the month twice.
4. Every field is written with `textContent`. Copy from a non-technical editor is trusted but
   unreviewed, and a stray `<` must not be able to break the page.
5. Sorted by start date, undated last, capped at 12 cards.

### Posters

`Poster` holds a **link**, not a picture. An image pasted into a cell is not exported by a
published sheet, and neither is `=IMAGE()`. Both arrive as an empty field, so both were ruled out.

ETC uploads a poster into the public Drive folder above and pastes the file link into the column.
Drive hands out a link to a viewer **page**, not to the image, so `posterUrl()` rewrites the three
shapes Drive produces into `drive.google.com/thumbnail?id=...&sz=w1200`, which serves the bytes.
Measured on 2026-09-01: that address returns `image/png` to an unauthenticated request for a file
in the public folder, and returns `text/html`, a sign-in page, for a private one.

Rules the rewrite follows:

1. Only `https://` is accepted, which is what refuses `javascript:` and `data:`.
2. A `drive.google.com` or `docs.google.com` link without a recognisable file id yields nothing
   rather than a guess, so pasting the sheet's own URL produces no image instead of a broken one.
3. Any other `https://` link is passed through untouched, so a poster hosted elsewhere still
   works and the site is not welded to Drive.
4. The image is `loading="lazy"`, and an `error` listener removes the whole `<figure>`. A deleted
   file, a folder nobody made public and a mistyped link therefore all degrade to exactly the card
   as it looked before posters existed, never a broken image icon.
5. The box is `aspect-ratio: 4/5` with `object-fit: contain`, so nothing is cropped. A poster is
   mostly words, and cropping one cuts off the detail it was made to carry. The fixed box also
   stops the card jumping about while the image downloads.

**The whole poster folder is public.** Files inherit the folder's permission, which is what makes
uploading a poster a two tap job rather than a per file sharing chore, but it also means anything
put in that folder is on the internet. The Malay instruction sheet says so in as many words.

`tools/create-poster-folder.gs` rebuilds the folder. It uses the Drive **advanced service** rather
than `DriveApp` on purpose: `DriveApp.createFolder` demands the full
`https://www.googleapis.com/auth/drive` scope, which is too much to grant an unverified script on
an account holding client work, while the advanced service honours `drive.file` and can only see
what it created itself.

### Where the Book button goes

Decided by `ctaUrl()`, in this order.

1. A `Link` typed into the sheet always wins. That is the manual override, and it is how one
   activity can point at an Instagram post or a form of its own with no code change.
2. An activity whose status is open goes to the **registration form**, with the activity name and
   its dates prefilled into the form's `Aktiviti` question.
3. Anything else goes to WhatsApp with the activity named in the message. A postponed or full
   activity means the visitor is asking a question, not registering, and handing them a
   registration form would be the wrong answer.

Two constants near the top of the activities script control this, live since 2026-09-02:

```js
var FORM     = 'https://docs.google.com/forms/d/e/1FAIpQLSeDn3Ik-v7ImJJDPC_4LSUu1Gk7PtzWmzLdkURqwQYiPCifLA/viewform';
var FORM_ACT = 'entry.1756381348';
```

**Both blank means the Book button falls back to WhatsApp**, which is exactly what it did before
the form existed. That is deliberate: the routing shipped before the form did, and the test suite
still proves that fallback by blanking the two constants.

| Thing | Where |
|---|---|
| Form, public | `.../forms/d/e/1FAIpQLSeDn3Ik-v7ImJJDPC_4LSUu1Gk7PtzWmzLdkURqwQYiPCifLA/viewform` |
| Form, edit | `docs.google.com/forms/d/1Q-jrsUz7VaLugq8nddsEgFrrN3jjkUTVMhCfjps2BnM/edit` |
| Answers | `docs.google.com/spreadsheets/d/1PlVIyEJZYF8UBvnoZmiiYlzdfQ3knboMBSMmmNeVJoY/edit` |
| Summary tab | same file, `#gid=943701826`, counts registrations and people per activity |
| `Aktiviti` question | `entry.1756381348`, first on the form, short text |

Proven end to end on 2026-09-02: the Book button on the live site opens the form carrying
`Petani Ladies Tour (4 - 6 September 2026)`, and the form page returns it in `partialResponse`
with `data-is-prepopulated="true"`. Negative control: the same form without the parameter carries
the name zero times.

The prefill is the entire point. A bare form link produces registrations that do not say which
event they belong to, and with several activities running at once nobody can tell them apart
afterwards. The dates travel with the name, so two runs of the same event are also told apart.

`tools/create-activity-form.gs` builds the form. **It should be run while logged in as
`ecopronetwork@gmail.com`**, because the form lands in the Drive of whoever runs it and
registrations carry members of the public's names and phone numbers. Those belong in ETC's
account, not in a personal one.

**It was not.** On 2026-09-02 the Ecopro Google login was not to hand, so it was run as
`taufiq0177@gmail.com` on Taufiq's explicit instruction, and the script shared both the form and
the answers file to `ecopronetwork@gmail.com` as an editor. Read back from the API, both now list
`ecopronetwork@gmail.com, taufiq0177@gmail.com` as editors, so ETC can use everything today.

**Ownership of the form and the answers spreadsheet still sits with `taufiq0177@gmail.com`, and
those answers are third parties' names and phone numbers.** That is now three objects waiting on
the same transfer, alongside the activities sheet and the poster folder. The script prints the
warning itself whenever it is run by anyone but ETC, so this cannot be done quietly by accident.

The form writes into **its own separate spreadsheet**, created by the same script. This is not a
detail. The activities sheet has a tab published to the public web, and one wrong click on
"publish entire document" in a file that also held registrations would expose every registrant.
The two never share a file.

### The language hook

`apply()` caches its node list at load, so it cannot see cards rendered afterwards. `apply()` now
ends by dispatching `etc:lang`, and the activities script listens for it and re-renders from data
already in memory. If you add any other late-rendered content, listen for that event rather than
extending `apply()`.

### Testing it

`node tools/acts-test.js` extracts the real script out of `index.html`, stubs the sheet at the
fetch boundary and asserts against a stubbed DOM with a faked clock. It tests the shipping code,
not a copy, so it covers the CSV reader, the heading check, the expiry rule and the language swap.
108 assertions, including a Google sign-in page arriving instead of data, a 404, a dead network,
reordered columns, a note containing a comma, a quote and a line break, a `javascript:` link, each
of the three Drive link shapes, a poster that fails to load, and a sheet with no `Poster` column
at all. Section 15 carries the live heading row verbatim, quotes and question mark included, so
this file fails the day the site stops accepting the sheet as ETC actually writes it.
Re-run it after any change to the renderer.

### Two things that will bite

**A published sheet is cached by the browser, and `cache: 'no-store'` does not fix it.** Measured
on 2026-09-01: a row added to the sheet reached the published CSV in about 5 seconds, but a browser
that had already loaded the page kept serving its cached copy. `no-store` still returned the stale
body. What works is bucketing the URL by the minute, `&t=` plus `Math.floor(Date.now()/60000)`,
which is what the code does.

**Renaming a tab does not change its gid**, so the published link survives a rename. Verified on
the live sheet.

**Publishing is not instant, and it is not consistent.** Measured on 2026-09-01 against the live
sheet: adding a row reached the published CSV in about 5 seconds, but clearing a cell took roughly
2 to 3 minutes, with a fresh cache busting parameter on every request, so the lag is Google's and
not the browser's. The minute bucket in the fetch URL adds up to 60 seconds on top. ETC's
instructions therefore say one to three minutes rather than one, because a person who is told
"a minute" and sees nothing will edit the row again and make it worse.

### Ownership

The sheet and the poster folder were both created in `taufiq0177@gmail.com`. As of 2026-09-01,
`ecopronetwork@gmail.com` is a **writer** on both, verified by reading the permissions back, so ETC
can already add, change and remove activities and upload posters. **Ownership has not moved yet,
for either object.**

The folder grant was made with `sendNotificationEmail: false`, so it sent no mail. The earlier
sheet grant went through a route with no such option, so Google did email `ecopronetwork@gmail.com`
about the sheet.

The final transfer follows the same route and the same traps as the booking form above: transfer
ownership as a separate step, and do not use Apps Script for it, because `DriveApp` demands full
Drive scope. The published link survives the change of owner, so the site keeps working right
through the handover.

**The Google sharing dialog does not work in Brave with Shields on.** It hangs on "Loading" and
the console fills with `net::ERR_BLOCKED_BY_CLIENT`. The collaborator above was added through the
Drive API instead. To use the dialog, turn Shields off for `drive.google.com` and
`docs.google.com` first.

## Domain

`kebunabi.com`, registered by ETC at **Namecheap** on 2026-07-27, expiring 2027-07-27.
ETC holds the account. Taufiq has no access and should not be given any.

An earlier version of this file recommended buying through Cloudflare Registrar. That advice
is obsolete: the domain is already bought and it stays where it is. Do not transfer it. A
newly registered domain is locked by ICANN for 60 days anyway (so until roughly 2026-09-25),
and there is no benefit that justifies moving a domain a non-technical owner has just learned
to log in to.

State as of 2026-07-27, verified: Namecheap default nameservers, `http://` redirects to a
Namecheap parking page, and port 443 does not respond so `https://` times out. This is normal
for a fresh domain and it is also why the address should not be shared publicly until it is
connected.

Namecheap's free email forwarding is already live on the domain, so `info@kebunabi.com` can
be pointed at an existing inbox without buying a mailbox. That covers the missing email
address in the contact section. Note the limit: forwarding lets ETC *receive* at that
address. Replying *from* it is a separate and fiddlier setup, and is not needed for launch
because most enquiries will arrive over WhatsApp.

## Hosting

Static files, so any static host works.

Decided for launch: rebuild the site on **Cloudflare Pages under an account owned by ETC**,
then retire the GitHub Pages copy. Not a transfer of this GitHub repository.

The reasoning: ETC needs the DNS, the certificate and the hosting to sit behind one login they
control, alongside the domain login they already have. Cloudflare covers all three for free.
Handing over a GitHub repository instead would mean a farm training centre maintaining a
developer account they will never open again, and the volunteer who built it staying on as the
permanent unpaid webmaster. That is the failure mode this project is specifically trying to
avoid.

### The nameservers did move, and why the earlier advice was reversed

An earlier version of this file said in bold: do not move the nameservers, because Namecheap's free
email forwarding only runs while the domain uses Namecheap's own DNS. That warning was accurate.
It was overruled on 2026-08-03 because keeping the domain on Namecheap made the apex impossible.

**The blocking fact.** Cloudflare Pages verifies ownership of a custom domain by looking for a
`CNAME` pointing at `<project>.pages.dev`. DNS forbids a CNAME at the root of a zone, which is why
Namecheap offers an `ALIAS` record instead. But Namecheap resolves `ALIAS` on its own nameservers
and hands out flattened `A` records, so an outside observer never sees a CNAME. Cloudflare's check
therefore fails permanently with:

```
verification_data: { status: "pending", error_message: "CNAME record not set" }
```

This was verified twice: once on the first attempt, and again after deleting and re-adding the
custom domain with the ALIAS already live and resolving to Cloudflare's own IPs. `www` validated
in under two minutes by comparison, because `www` is a genuine CNAME. It is not a timing problem
and no amount of waiting fixes it.

So the choice was between a working apex and Namecheap's email forwarding. The apex won, because
`kebunabi.com` is the address that goes on signage, in Instagram bios and in WhatsApp messages,
and because the forwarder was under two hours old and had never carried a real message. The site
publishes `ecopronetwork@gmail.com` as the contact address, not `info@`, so nothing a visitor can
see depended on it.

**The cost, stated plainly.** The moment the nameservers changed, Namecheap greyed out both
REDIRECT DOMAIN and REDIRECT EMAIL with "To perform this function from your account, you must
first change your nameservers to Namecheap default." `info@kebunabi.com` stopped forwarding at
that instant. The `eforward` MX records and the SPF TXT were copied into the Cloudflare zone
before the switch, so the DNS still points at Namecheap's mail servers, but Namecheap will no
longer honour the forwarding rule behind them. **Cloudflare Email Routing has to replace it.**
That was done on 2026-08-05 and is described under "Email Routing" below. The cost turned out to
be about twenty minutes, not a lost address.

**Rollback.** Set the nameservers at Namecheap back to `dns1.registrar-servers.com` and
`dns2.registrar-servers.com`. The BasicDNS records are still on file there and the email forwarder
reappears. The apex goes back to being impossible.

### Registrar account state, as left on 2026-08-03

Namecheap account `kebunabi`, "Ecopro Hakimi". The panel was read first, then changed.

| Thing | State | Changed by this work |
|---|---|---|
| Registrant email | `ecopronetwork@gmail.com`, the same account that owns the booking form | no |
| Contact verification | **Cleared.** Was pending with 7 days left | ETC cleared it |
| Auto-renew | On | no |
| Domain privacy | On | no |
| Two factor auth | Covered in the handover action list, not recorded here | no |
| Nameservers | `anirban.ns.cloudflare.com`, `elsa.ns.cloudflare.com` | **changed from Namecheap BasicDNS** |
| Email redirect | `info@` to `ecopronetwork@gmail.com`, then **disabled by the nameserver move** | added, then lost |
| Parking page | Off | **turned off** |
| URL redirect | None, and no longer offered | removed by ETC |
| Host records | Namecheap's are now bypassed | ALIAS + CNAME added, then superseded |

The parking page setting had to go off as well as the record being deleted. Deleting the record
alone leaves Namecheap free to recreate it.

**Correction to an earlier claim in this file.** The email forwarding was once described here as
live on the strength of the `eforward` MX records resolving. Those ship with BasicDNS by default,
so they proved the plumbing existed, not that anything was connected to it. The panel confirmed no
forwarder was defined. One was added on 2026-08-03 and then disabled hours later by the nameserver
move described above.

### Cloudflare account and zone, created 2026-08-03

Account `0daa6f56663b42b9a83a75a06968515f`, "Ecopronetwork@gmail.com's Account", created by Taufiq
using ETC's own address so ETC owns it. Free plan. Zone `c49f7e95916d6132c0d95d2dfef9cac7`.

Account creation is gated on an email verification click that no amount of dashboard fiddling can
bypass. Until it is done Cloudflare redirects every create route to `/pages/verify-email` and the
API refuses with `403 code 8000077, "Your user email must been verified"` (their spelling). The
dashboard modal has no dismiss control. Worth knowing before assuming a stale screen.

Records placed in the zone by hand, because Cloudflare imported nothing when the zone was added:

```
CNAME  kebunabi.com      -> kebunabi.pages.dev   proxied
CNAME  www.kebunabi.com  -> kebunabi.pages.dev   proxied
MX     kebunabi.com      -> eforward1/2/3 (10), eforward4 (15), eforward5 (20)
TXT    kebunabi.com      -> v=spf1 include:spf.efwd.registrar-servers.com ~all
```

All six mail rows above, the five `eforward` MX and the Namecheap SPF TXT, were deleted on
2026-08-05 when Email Routing took over. The
zone now holds the two CNAMEs plus three Cloudflare MX rows, a DKIM TXT and a Cloudflare SPF TXT.

The apex `CNAME` is legal here only because Cloudflare flattens CNAMEs at the zone root. That
flattening is the entire reason the nameservers had to move.

**The trap that cost 45 minutes: a zone added through the API never provisions.** Creating the
zone with `POST /zones` returns 200 and a pair of assigned nameservers, and you can add DNS records
to it happily. But it sits at `status: "initializing"`, `meta.step: 1`, `activated_on: null`, and
**Cloudflare's nameservers answer `REFUSED` for it**. Once the registrar delegation has moved, that
means the domain resolves nowhere at all: validating resolvers return `SERVFAIL`. It looks
identical to ordinary propagation lag and it never clears, because Cloudflare is waiting on the
dashboard onboarding nobody completed. `PUT /zones/{id}/activation_check` refuses with
`81163, "The zone status prevents the operation"`.

The cure is to walk the onboarding in the dashboard at `/{account}/{zone}`, which redirects to
`/select-plan`. Choose **Free**, then **Continue to activation**, then **I updated my nameservers**.
The zone flips to `status: "pending"`, `meta.step: 2`, and starts answering DNS immediately.
Pending is enough; it does not need to reach `active` to serve.

Beware: on the `/select-plan` screen a bare button reading `free` opens the paid **upgrade**
comparison modal, where Free is already marked *Current*. That is the wrong control. The one you
want is the `Select plan` button inside the Free card.

**Order matters.** Complete the zone onboarding *before* changing the nameservers at the registrar.
Doing it in the other order, as happened here, takes the domain down for the gap.

### Email Routing, configured 2026-08-05

`info@kebunabi.com` forwards to `ecopronetwork@gmail.com`. Cloudflare Email Routing on the zone,
free, replacing the Namecheap forwarder the nameserver move killed.

| Piece | State |
|---|---|
| Destination address | `ecopronetwork@gmail.com`, verified |
| Rule | literal `info@kebunabi.com` -> forward, enabled |
| Catch-all | present but disabled, so unmatched addresses are rejected |
| Service | `enabled: true`, `status: ready`, `synced: true` |
| DNS | 3 Cloudflare MX, DKIM TXT at `cf2024-1._domainkey`, SPF `include:_spf.mx.cloudflare.net` |

**No verification email was needed.** The README previously assumed a click in ETC's inbox was
required. It was not: Cloudflare returns `status: "verified"` the instant you add a destination
address that matches the account's own login email, and `ecopronetwork@gmail.com` is exactly that.
Adding any *other* address would still need the click. This is the difference between needing ETC
to act and not needing them at all, so it is worth knowing before planning around them.

**Email Routing refuses to install its DNS while foreign MX rows exist.** "Add missing records"
fails with *"Existing non-Cloudflare MX records conflict with Email Routing. Remove or update them
and try again."* The five `eforward` MX rows and the Namecheap SPF TXT had to be deleted first.
Deleting them cost nothing, since Namecheap had already stopped honouring the forwarder behind
them. Once they were gone the same button installed all five records and locked them, and the
service flipped from `unconfigured` to `ready` on its own.

**Verified without sending anything.** An SMTP probe from another host, stopping at `RCPT TO` and
quitting before `DATA`, proves acceptance with no message delivered:

```
RCPT info@kebunabi.com          -> 250 2.1.0 Ok
RCPT randomtypo@kebunabi.com    -> 550 5.1.1 Address does not exist
```

That second line is the catch-all behaviour: a typo bounces back to the sender rather than being
silently binned, which is the outcome to prefer. Note that port 25 is blocked on the usual dev
machines, so the probe has to run from a VPS.

**Rollback**, if Email Routing ever has to go: disabling it in the dashboard removes the Cloudflare
mail rows. Re-add the five `eforward` MX and the Namecheap SPF TXT listed above to return the zone
to its 2026-08-03 shape, though the forwarder itself only works again if the nameservers also go
back to Namecheap.

**The handover sheet used to contradict all of this, and was rewritten on 2026-08-16.**
`tools/handover-instructions.html` was a first-time setup guide written on 3 August. It told ETC in
bold not to move the nameservers and to leave the `eforward` rows alone. The nameservers moved that
same day and the `eforward` rows were deleted two days later, so anyone following it would have put
the website and the mail back on Namecheap and broken both. It is now an operations sheet for a site
that is already live: which of ETC's three accounts holds what, how to upload a change, how to roll
one back, the three things not to touch, and how `info@` actually works. The rendered PDF is
`Kebun Abi - running the website.pdf`. The old `Kebun Abi - putting the website online.pdf` was
deleted rather than left where someone could print it by mistake; it is still in git history if it is
ever wanted.

### No wildcard DNS record

Considered and rejected. A `*` record would send every possible subdomain to Cloudflare, which
holds no certificate for names that are not registered as custom domains on the Pages project.
A visitor typing `shop.kebunabi.com` would get a browser security warning rather than a clean
"server not found", which reads as broken rather than absent. Explicit `@` plus `www` is what
Cloudflare validates and it covers the entire intent.

Separately, do not use Namecheap's **ADD WILDCARD REDIRECT** control. It is a URL redirect, not a
DNS record, and Namecheap no longer offers it now that the nameservers have moved.

None of this is a transfer. The domain stays registered at Namecheap and keeps renewing there;
only the answer for the website moves. Worth saying plainly to ETC, because the two get confused
and the 60 day lock makes a real transfer impossible right now anyway.

Deploying is a drag and drop into Cloudflare Pages. No git, no build step, no command line.
Whoever holds the ETC account can do it.

**Do not hand over this working directory.** It carries `drafts/` and `source/`, which hold
internal notes about the client and the original full size photographs. Both are gitignored, so
they are invisible on GitHub and very visible inside a zip. Run

```
python3 tools/build-launch-bundle.py
```

which writes `dist/` and `kebunabi-site.zip` containing only `index.html` and `assets/`. It also
performs the three launch edits so nobody hand edits HTML on the day: the `noindex` tag goes, the
draft banner goes, and the Open Graph tags repoint to `https://kebunabi.com/`. Every one of those
is asserted, so the script fails loudly rather than shipping a half-edited page. `dist/` and the
zip are gitignored; rebuild rather than commit them.

`tools/handover-instructions.html` renders to *Kebun Abi - putting the website online.pdf* with
`weasyprint`. It is written for a non-technical reader: Cloudflare signup, drag and drop deploy,
the two Namecheap DNS rows, and the checks afterwards. It says in as many words that this is not
selling or moving the domain, because that is the sentence that frightens owners into stopping
halfway, and it tells them twice not to touch the nameservers or the `eforward` rows. The
post-launch checklist ends with sending a test mail to `info@kebunabi.com` on the same day, so a
broken forward is caught in minutes rather than discovered by a lost enquiry.

Once the Cloudflare copy is live and the domain resolves, do **not** delete this repository
straight away. The preview link has already been sent to ETC, so it may end up pasted into a
WhatsApp group, an Instagram bio or a poster. Deleting the repo turns every one of those into
a dead link.

Instead, replace `index.html` here with a redirect stub and leave the repo up for a year:

```html
<!DOCTYPE html>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url=https://kebunabi.com/">
<link rel="canonical" href="https://kebunabi.com/">
<p>Ecopro Training Centre has moved to <a href="https://kebunabi.com/">kebunabi.com</a></p>
```

Delete the `assets/` folder at the same time so there is only one copy of the photos in
public. After a year, when nothing is still pointing here, delete the repository.

## Content provenance

All copy, photography and the logo come from ETC's own Softr site at
`https://ecopro-my.softr.app/`. Two stock photographs that shipped with the Softr template
were discarded. The English text was drafted for this build and still needs ETC's sign-off.
No facts were invented: every figure on the page traces back to ETC's own words.

On 2026-07-28 ETC sent 41 further photographs over WhatsApp, nearly all captioned with the
workshop, partner and year. They were pulled out of the chat on 2026-08-02 and now live in
`assets/gallery/` as `g01.jpg` to `g41.jpg`. That is the only copy outside WhatsApp, so this
repository is now ETC's photo archive as well as its website.

`g42.jpg` arrived later, on **2026-08-03**, and is the only photograph not from that batch.
Sakiinah asked for it under `Bengkel & latihan / Workshops & training` and supplied the caption in
both languages herself. It is a group shot from the catfish workshop, so it is the one gallery
tile that pairs with an entry in the `#bengkel` list.

**The academic's name, resolved.** `#bengkel` had named her `Dr. Khalidah Abd Hamid` since the
Softr site; the `g42` caption said `Dr Noor Khalidah`. Both came from ETC and both were partial.
Taufiq supplied the full form on **2026-08-03**: **Dr. Noor Khalidah Abdul Hamid**, which contains
both earlier renderings and explains them. It is now written the same way in all three places, the
`.m` span in `#bengkel` and the `g42` figcaption plus its `alt`. Note the provenance: this came
from Taufiq, not from Sakiinah, so it is worth her eye on the review pass even though it is not in
doubt.

The Malay rendering of the school, `Pusat Pengajian Sains Kajihayat`, was written here rather than
supplied by ETC. It is the only phrase in that caption not traceable to them, so it stays on the
review list.

### Consent

Several photographs show children clearly, including `Eco School 3, Pottery class, 2025`,
`Tote bag class, Projek Anak Didik 2025` and `Eco Heroes English class, 2026`. These were held
back at first, because permission for a Facebook post to followers is not automatically
permission for a public website. **Taufiq confirmed on 2026-08-02 that all of them are consented
and instructed that all photos go up.** That is recorded here so the decision has an owner and a
date rather than looking like an oversight. If ETC ever asks for one to come down, delete the
file and its `<figure>` block; nothing else references them.

ETC was then asked directly, in plain terms, whether any photograph should be taken off before
the site goes public. **Sakiinah answered on 2026-08-03: "I want all the photos."** The question
was put to her explicitly rather than inferred from her silence, and that is the answer on record.

### Captions and categories

27 of the 41 arrived with ETC's own caption; 14 arrived with none.

On **2026-08-02** Sakiinah reviewed the published gallery and replied with ten screenshots. In
each one she had numbered the tiles 1, 2, 3 and so on, then typed the matching list in the message
body. Every number decoded cleanly against the published order, so the whole batch is sourced, not
inferred. She filed all 41 photographs into named categories, which is why the gallery is now
twelve `.galgroup` sections rather than one flat grid.

The category is the `<h3>`. A `<figcaption>` underneath only carries what is specific to that one
photograph, so ten tiles correctly have no caption: their category already says everything ETC
told us about them. An empty caption here is a decision, not an omission.

Caption changes made in that pass, all in her words:

- `g01` gained the full APPGM line.
- `g02` the Nawaitu documentary year moved 2025 to 2026 and gained a link to the programme.
- `g36`, `g37` captioned `Kg Ewa, Langkawi`.
- `g40`, `g41` captioned `Earth Festival`, from her note that the bottom two were from it.

One group briefly had no name from ETC. She placed `g31` "next to the Yayasan Hasanah photo" but
did not say what to call the pair, so the heading was a guess, `Pengiktirafan / Recognition`,
carrying a `.tbc` badge. On 2026-08-03 she supplied `Pertandingan / Competition` herself and the
badge came off in `d745146`. **There are now no invented words and no `tbc` tags in the gallery.**

Earlier, three edits were made to ETC's caption text, all of them removing words aimed at Taufiq
rather than at a reader: `(only if you allow)` was dropped from the padiponic caption, and the two
photos captioned `And this already has permission` and `Else use this instead` are published with
no caption. One photograph sent in the same batch was a Namecheap screenshot and is not included.

### Catfish

In the same 2026-08-02 reply: "Catfish xyah la, we haven't been rearing it for quite sometime.
Boleh replace with chicken farming." Catfish was therefore swapped for chicken farming everywhere
the page describes what ETC **currently** teaches: the meta description, the Fields taught list,
and both trainer biographies.

The `#bengkel` entry `Bengkel Penternakan Ikan Keli Lestari / Sustainable Catfish Farming Workshop`
was deliberately left alone. That section is a record of workshops that actually ran, with a named
partner. Rewriting it would turn a true record into a false one.

### The cycle diagram

ETC extended the curriculum loop from six steps to eight: step 06 became integrated duck and
organic rice, and Biochar and Urban Rice Farming were added as 07 and 08.

The ring is not a layout, it is eight hand-placed coordinates. Each node sits on a circle of
radius 36% at 45 degree intervals starting at the top, and the SVG chevrons sit halfway between
them at 22.5, 67.5, 112.5 and so on. **If a step is ever added or removed, both the
`.cycle-list li:nth-child(n)` positions and the chevron rotations have to be recalculated.**

The ring breakpoint moved from 860px to 1180px and the circle widened to 1000px. Step 07 carries a
full paragraph rather than one line, and at the old size it overlapped steps 06 and 08. Below the
breakpoint the stacked list takes any number of steps at any length.

### Clicking a photo

Every tile is a plain `<a>` pointing at its own image file, wrapped around the `<img>`. With
JavaScript off, clicking one opens the photo. With JavaScript on the click is intercepted and the
same file is shown in a `<dialog>`, so **Escape, focus trapping and the backdrop are the browser's
job rather than ours**. The file is already in cache from the tile, so opening a photo downloads
nothing and the lightbox costs no extra bytes.

Arrow keys and swipe move between photos and wrap at both ends. There is deliberately no
"n of 41" counter: ETC asked for it gone, and the number would need changing every time a photo
is added or removed. Modified clicks (Ctrl, Cmd, Shift, middle) are left alone so "open image in
new tab" still works.
The control labels live in `<span class="sr">` rather than in an `aria-label`, because the
language toggle swaps `innerHTML` on `[data-en]` nodes and cannot translate an attribute.

### Why the tiles are not a uniform grid

The gallery used to force every photograph into a 4:3 tile with `object-fit:cover`. It looked
tidier and it was wrong: 25 of the 41 photographs are portrait or square, and the seven tallest
lost **58% of their height**, which cut the faces out of the group shots. On 2026-08-03 ETC asked
to "adjust the photos so that the faces have a clearer view".

So each photograph now keeps its own shape. Rows are ragged by design. **Do not reintroduce a
fixed `aspect-ratio` or `object-fit:cover` on `.gal img` to tidy the rows up.** That is the exact
change ETC asked to have undone, and it is not obvious from looking at the page that anything is
being cropped.

Two things here are load bearing and look like fussiness:

1. `height:auto` in `.gal img`. Without it the `width` and `height` attributes on the tag win and
   every photograph renders 900px tall. This already happened once.
2. The lightbox is its own `(function(){...})()`, separate from the block above it. That block
   returns early on browsers with no `IntersectionObserver`, and the gallery should still open
   there. Do not merge them.
