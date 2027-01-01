# How to Cut a Release (Bierfest Games)

This guide keeps every release clean, repeatable, and consistent with our repo rules (Semantic Versioning, Conventional Commits via `.husky/commit-msg`, and synced docs).

---

## 1. Pick the Version Number (SemVer)

Format: `vMAJOR.MINOR.PATCH` (e.g., `v0.2.0`)

* **PATCH (`0.2.1`):** Bug fixes, tiny pixel/coordinate tweaks, typo fixes.
* **MINOR (`0.3.0`):** New discipline, major UX/mobile feature, new sponsor, new screen.
* **MAJOR (`1.0.0`):** Full tournament release (all disciplines and the grand finale).

---

## 2. Regenerate Assets (only if a generator changed)

If you edited any script in `tools/`, regenerate its output (`I8` PNG + JSON, or the tracks) before tagging:

```bash
node tools/generate_music.mjs
node tools/generate_app_icons.mjs
```

If anything in the game **looks** different from before, have the pictures of the festival booklet taken again, look at them, and print it:

```bash
node tools/capture_guide.mjs
node tools/print_guide.mjs bierfest-games-booklet.pdf   # goes with the release as a file, not into the repo
```

The pictures on the front page of the repository (`doc/pictures/`) are taken by the same tool:

```bash
node tools/capture_guide.mjs readme-
```

Open the updated PNGs briefly in Aseprite or the browser (`Ctrl+F5` / `Cmd+Shift+R`) to confirm nothing clipped.

---

## 3. Bump Version Strings

Update the version in **all 3 places**:

1. `package.json` and `package-lock.json`, both at once: `npm version X.Y.Z --no-git-tag-version` *(no leading `v`)*
2. `js/core/App.js` → `this.version = "vX.Y.Z";`
3. `index.html` → `<title>Bierfest Games vX.Y.Z</title>`

---

## 4. Update Documentation

1. **`README.md`:**
   * Bump the version tag in the title & intro note.
   * Move newly finished features from **Roadmap** into **What's Working Right Now**.
   * Update **Controls** or **Project Layout** if anything changed.
2. **Release notes & PR docs in `doc/releases/`:**
   * Create `doc/releases/vX.Y.Z-release-notes.md` (casual English, user-facing highlights, fixes, how to run, roadmap).
   * Create `doc/releases/vX.Y.Z-pull-request.md` (summary, key changes by area, test checklist, follow-up work).
3. **Specs in `doc/`:**
   * If controls, architecture, audio, or discipline rules changed, update the matching spec doc (e.g., `doc/bierfest-games-ui-ux-guidelines.md`).

---

## 5. Smoke-Test Checklist (Before Committing)

First the automatic checks (CI runs all but the last one for every push, and the last one for the version tag):

```bash
npm run lint
npm run test:all
npm run test:screens
npm run test:e2e   # about 50 minutes; once before: npx playwright install chromium
```

Then by hand what a script cannot judge (sound, real phones), via VS Code Live Server (`http://127.0.0.1:5501`) or `npm run dev`:

- [ ] **Boot Screen:** Loads to 100%, shows correct `SYSTEM REVISION vX.Y.Z`, advances cleanly on key/click/tap.
- [ ] **Testing Office (`?check`), once on every real device at hand:** the stamp says `APPROVED`, no gaps in the music. Keep the reports with the notes of the release.
- [ ] **Intro:** Audio plays cleanly (no overlap), keg tap works, skipping stops audio immediately.
- [ ] **Title Screen:** `BIERFEST GAMES` sways to the waltz over the beer, foam and bubbles move, scroller text accurate. `INTRO` plays the opening again, and from a keyboard or a gamepad every sign can be reached.
- [ ] **The Booklet:** `GUIDE` opens it, the band plays on, `To the tent` leads back to the same title screen. On a real phone: it scrolls with a thumb, sideways and upright, and nothing is below the camera.
- [ ] **Lobby:** *Funiculì, Funiculà* plays and makes way for the sponsors, typing names with `A`/`D`/`B` works, all 8 sponsors cycle with flags & anthems, return opens `NEXT` (`START!` pre-selected), delete removes the chosen player.
- [ ] **The Slate:** The fly sits down twice, `ASK HER AGAIN` draws others, a mat can be put down and taken away with a thumb, and the minutes are about right.
- [ ] **The Tab:** Close the game in the middle of a tournament and open it again: the beer mat says where you are, and `CARRY ON` goes on from there. After the prize-giving it is gone.
- [ ] **Warm-Up:** The ritual fits the figure, its noises come on time, the fingers close one after the other, a tap skips it.
- [ ] **Gameplay (every event, a new one twice):** Runs cleanly without ghost pixels, passes results into **Judges**, changes promille (`BAC`) as announced. `?event=3` starts one of them directly.
- [ ] **Duel:** Two people at one phone, both fingers down at the same time; with an odd number of players the Smith sits down.
- [ ] **Table Four:** The band stops, nobody moves, white bubbles mean nothing, gold means now; both mats can be read in time, and `A` held after the answer drinks at once. All five customs work with two thumbs on a real phone, above all both barrels held at once.
- [ ] **Table (Table Four, Bottle Caps):** Up to four play in turn, five to eight sit down at two tables, and the jury looks at two of them at a time.
- [ ] **The Fair Run:** All stations, a stop at the loo, the shadow of the fastest from the second run on, the leader last, points twice in the overall table. With five players or more: the short course.
- [ ] **Training:** Event, figure and head can be chosen, `AGAIN!` starts at once, no world records and no promille.
- [ ] **Jury:** The rope moves for several fingers at once, and nobody skips the total by hammering.
- [ ] **Behind the Tent:** The drink fits the figure, the slate tells the truth about the next event, one tap leads on.
- [ ] **Standings & Podium:** Columns aligned, `B` returns to Lobby from Standings, `REMATCH` asks first, a tap elsewhere continues.
- [ ] **Prize-Giving:** Everybody who has played marches in, tapping claps (several fingers at once), nothing ends by tapping, `SHORTER, PLEASE` does; the keg rings when the flute stops. After a rematch the short version.
- [ ] **Nobody Knows Who Has Won:** After the last event the slate is below a cloth, and on the podium name and points are only to be seen once the cloth has flown off. With more than three players everybody else gets a certificate, no two the same, and what it says is true. `THE SLATE` shows the final result.
- [ ] **The Wish:** After the three cheers the winner gets what it says in the sign-up book; the slate reads the same, it ends with `GRANTED`, and then the flag comes. `SHORTER, PLEASE` leads to it first and past it with the next press.
- [ ] **The Flag:** It gets stuck; every tap is a pair of hands (several fingers at once), and it gets to the top without any as well. The anthem goes on with every `RUCK!`, and the Lower Village hangs from the flag in the end.
- [ ] **The Photograph:** Everybody who has played is on it, with the right names. `PHOTO` shows it again after the last dance has begun, `TAKE IT HOME` opens the share sheet on a phone and saves a file anywhere else. A small one stands on the shelf of the festival office afterwards.
- [ ] **The Last Dance:** Signs appear after a few seconds, and nobody has to press one. After a minute the band has gone and only the tuba is left. After a rematch there is no flag at the rope, no photograph and no dance.
- [ ] **Pause:** `Esc` / `P` / `PAUSE` stops the clock; resume counts in; skip and abort ask first.
- [ ] **Desktop Mouse:** Left-clicks work on menus, lobby & gameplay **without** showing `#mobile-controls`.
- [ ] **Mobile Touch (Portrait + Landscape):** Check button labels, nothing important behind thumbs or camera, the rotate notice, full screen, native name keyboard (no iOS auto-zoom), and WebAudio unlock on first tap.
- [ ] **Silence:** Nothing plays on while the phone is locked or the pause menu is open; the hum of the tent ends with the turn.
- [ ] **Browser Console:** Zero red errors / missing asset warnings.
- [ ] **On the Web:** the run *The village on the web* is green, and its address shows the new `SYSTEM REVISION` (it may take ten minutes and a second start; whoever has played before first gets the old one from the cellar).
- [ ] **No Network:** Open it on a phone until the boot screen says `THE CELLAR: FULL`, switch to flight mode, close it, open it again: it starts, and `GUIDE` has all its pictures. On an iPhone also from the icon on the home screen.
- [ ] **Other Browsers:** *Actions > Other browsers > Run workflow* on GitHub is green (Firefox, and WebKit on a Mac); look at the pictures it has taken.

---

## 6. Commit, Tag & Push

Check status first so no junk/temp files sneak in:

```bash
git status
```

Stage and commit using a valid **Conventional Commit** (enforced by `.husky/commit-msg`):

```bash
git add -A
git commit -m "chore(release): prepare vX.Y.Z release notes, docs and version bump"
```

Create an **annotated Git tag** and push both branch and tag:

```bash
git tag -a vX.Y.Z -m "vX.Y.Z - Short release title"
git push
git push --tags
```

> **Tip:** If you use a Pull Request flow on `main`, open the PR first using the contents of `doc/releases/vX.Y.Z-pull-request.md`, merge it, then pull `main` and create/push the `vX.Y.Z` tag on the merge commit.

---

## 7. Publish the GitHub Release

1. Open your repository on GitHub → **Releases** → **Draft a new release**.
2. Choose tag **`vX.Y.Z`**.
3. Set the title (e.g., `v0.2.0 — Mobile & UX Update`).
4. Paste the contents of `doc/releases/vX.Y.Z-release-notes.md`.
5. Attach the booklet as a PDF (`node tools/print_guide.mjs bierfest-games-booklet.pdf`), and screenshots or a short film if there is something new to be seen.
6. Click **Publish release**!

---

## 8. Quick Troubleshooting

* **Husky rejects the commit message:** Make sure it starts with an allowed prefix like `feat(...)`, `fix(...)`, `docs(...)`, `style(...)`, `refactor(...)`, or `chore(release): ...`.
* **Need to move a tag before sharing?**
  ```bash
  git tag -d vX.Y.Z
  git push origin :refs/tags/vX.Y.Z
  ```
  Then re-tag on the right commit and `git push --tags`.
* **Browser still shows old sprites/JS:** Hard-reload (`Ctrl+F5` / `Cmd+Shift+R`) or disable cache in DevTools.
* **The published game stays old:** the first start after a release still comes from the cellar (`sw.js`), the next one is new. If it is not, look at `sw.js` at the published address: its first lines name the edition.
* **The cellar itself is broken:** publish `sw.js` as it lies in the repository, with `const STOCK = null;`. It clears itself on every device at the next start.
