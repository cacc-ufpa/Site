# Mural

A shared whiteboard on the home page (`/#mural`) where students leave a drawing or signature. Contributions are never edited by others, every one is moderated before it shows up, and moderators can remove one later.

## Contribution flow

1. **Make it** at `/mural/enviar`: draw on the page (`DrawingPad`) or upload an image (`WhiteboardConverter`), which is converted to the whiteboard style (background removed, colors snapped to the marker palette). Both produce a PNG cropped to its visible pixels.
2. **Place it** on the home board: "Colocar no mural" keeps the PNG in memory and changes page without reloading (`navigate` from `astro:transitions/client`), so it survives the trip; a reload drops it. It arrives selected on a random free spot; the author drags it and resizes it from the corners.
3. **Send it**: "Confirmar" asks for name, entry year and consent, checks them (`invalidFields` in `src/lib/mural-submission.ts`) and posts the PNG plus its position to Netlify Forms (form `mural`). Nothing reaches the repository yet.
4. **Moderate it** (see below). Once approved, it is a commit and appears after the next deploy.

## Whiteboard conversion

Uploads run through `src/lib/whiteboard.ts` in the browser, in one of two modes:

- **Desenho** keeps the artwork. The background is the median color of the image border. Background-like pixels connected to the border are removed according to the level slider. Pixels enclosed by strokes are only removed when they nearly match the paper (inside an "o", for example), so light fills inside an outline stay.
- **Imagem pronta** traces edges, for photos and ready-made images.

Each kept pixel takes a marker color. Grays go to black. Any other color picks the marker with the closest hue, with lightness only separating similar hues (brown from orange). Muted and pastel tones therefore keep their color instead of turning black.

## Data model

Each approved contribution is two files:

- `public/images/mural/<slug>.png`, the image.
- `content/mural/<slug>.md`, frontmatter only:

```yaml
name: "Ana Silva"
turma: "2023" # year the author entered the course
image: "/images/mural/<slug>.png"
x: 1600 # position and size in board units
y: 900
width: 200
height: 200
date: 2026-11-30
code: "K7P2QX" # code from the notification email
submission: "65a1f0c2e4b0d1a2b3c4d5e6" # Netlify submission ID
```

The slug is `<approval date>-<name>-<last 6 characters of the submission ID>`. Every field is required: the site, the tests and both scripts read these files with `contribuicaoSchema` (`src/lib/schemas.ts`), so a broken file fails the build, the tests and the next moderation run alike. The home page passes the board only the fields it shows, so `code` and `submission` never reach the page HTML.

## Board rules

All geometry lives in `src/lib/mural-geometry.ts`, shared by the site, the tests and the approval script.

- The board is 1200 units tall and at least 2400 wide. When a 320×320 contribution no longer fits anywhere, it grows sideways in steps of 600 (`boardFor`).
- A contribution takes at most 320×320 units of area, has sides of at least 40 and keeps 12 units of space from its neighbors.
- The view opens zoomed out as far as allowed (the board covers the frame, with no empty area around it) and zooms in up to 6×. There is no mouse-wheel zoom; the wheel scrolls the page.

## Moderation

Moderators are the people with write access to the GitHub repository. None of them needs a Netlify account: they see submissions in the notification email and approve through GitHub, which reads Netlify with one shared token.

1. Netlify emails each moderator a notice for every new submission, with the name, the entry year, a link to the image and a six-character code.
2. **Approve**: in GitHub go to **Actions → Aprovar contribuição do mural → Run workflow** and paste the code (the submission ID from Netlify → Forms → mural works too). The workflow (`scripts/mural-approve.ts`):
   - checks the name and entry year with the same rules as the form, since anyone can post to Netlify Forms directly;
   - re-encodes the image (drops anything besides pixels, caps it at 1024 px);
   - corrects the size to the image's proportions and the limits;
   - if another approved contribution already took that area, moves it to the nearest free spot and says so in the run summary;
   - commits the two files to `main`, which triggers the deploy.
3. **Reject**: do nothing, or ask someone with Netlify access to delete the submission. Nothing was ever public.
4. **Remove** (an author's request under the LGPD, or something that slipped past moderation): in GitHub go to **Actions → Remover contribuição do mural → Run workflow** and paste the email code or the slug (the file name in `content/mural/` without `.md`). The workflow (`scripts/mural-remove.ts`):
   - stops without changes if the reference matches no contribution or more than one;
   - deletes the two files, runs the tests and commits to `main`, which triggers the deploy;
   - then deletes the submission from Netlify Forms, which still holds the image, name and entry year.

   The workflow has no field for a reason: its logs and commits are public.

Approval and removal share one `concurrency` group, so they run one at a time: two approvals can't take the same spot, and no run has its push rejected by another.

### Setup

- Netlify: form detection enabled. It finds the hidden form that `/mural/enviar` renders from `MURAL_FIELDS` (`src/lib/mural-submission.ts`), so the form and what the page posts can't drift apart.
- Netlify: one form submission email notification for the `mural` form per moderator. Addresses outside the Netlify team work for free once their owner confirms them.
- GitHub repository secret `NETLIFY_AUTH_TOKEN`: a Netlify personal access token that can read and delete the site's form submissions.
- GitHub repository variable `NETLIFY_SITE_ID`: the site ID from Netlify (Site configuration → Site details).
- Each moderator is a GitHub collaborator with write access.

In local development there is no Netlify Forms, so sending is simulated and the page says so.

## Checks

CI (`.github/workflows/ci.yml`) runs the tests on every push, including one that reads `content/mural` with the schema and fails if any two contributions overlap or leave the board. Both moderation workflows run the same tests before committing.

## Decisions

- **Moderation happens before anything reaches GitHub.** The repository is public, so a pull request per submission would expose unmoderated images. Submissions wait privately in Netlify Forms; approval is a GitHub Action, which keeps "has write access" as the moderator rule and leaves an audit trail.
- **Collisions are resolved at approval.** Two pending submissions can ask for the same area. Instead of reserving spots (which needs shared server state), the first approved keeps its place and the next moves to the nearest free spot. New contributions start on a random free spot, so collisions stay rare.
- **One board that grows sideways.** The CACC wants a single board for everyone (about 30 students per year). It grows horizontally, not downward, because on a phone a vertical drag scrolls the page.
- **Markers are matched by hue in OKLab.** Matching by full color distance turned muted purples black. CIELAB hue bends blues toward purple and left the CACC mascot halfway between the blue and purple markers. Background distance stays in CIELAB, where the level slider was tuned.
- **Drawings and uploads are both PNG.** Storing strokes as vectors would add a second format with no gain on the board.
- **Moderators work from email and GitHub, not the Netlify dashboard.** Netlify charges per team member and GitHub collaborators are free, so any number of moderators can approve. The submission code exists because the notification email may not show Netlify's submission ID.
- **Removal deletes the files instead of hiding them.** A hidden contribution would keep the image public in the repository, which doesn't answer an LGPD request. The image still stays in git history; erasing it from there would mean rewriting `main`, which is left for a concrete request that needs it.
- **Removal also deletes the Netlify submission, after the push.** Otherwise the author's data would outlive the removal. It runs last so that a Netlify failure never leaves the contribution on the site.
- **Netlify Forms instead of a backend.** The site has no database or login; Netlify Forms gives private storage, spam filtering and email notices for free. Identity is self-declared (name and entry year), checked by moderation.
