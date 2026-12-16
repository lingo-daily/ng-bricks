# LIB-18 Make @angular/service-worker an optional peer dependency — implementation plan

- Jira: [LIB-18](https://lingo-daily.atlassian.net/browse/LIB-18)
- Originally GitHub issue: [lingo-daily/ng-bricks#13](https://github.com/lingo-daily/ng-bricks/issues/13)
- Branch: `fix/LIB-18-Make-@angular/service-worker-an-optional-peer-dependency` (a `fix/*` branch, so
  merging publishes a patch release)

> **This is a living document.** Keep it up to date as work goes on: what's done, what's left, and
> any decisions made along the way. Another agent or developer should be able to pull the branch and
> carry on from here. `/curtail` deletes it before the branch is merged.

## Problem

`projects/ng-bricks/package.json` lists `@angular/service-worker` as a required peer dependency, but
only the `application-updates` entry point imports it
(`projects/ng-bricks/application-updates/src/sw-update.service.ts`). `file-uplink`, `messaging` and
`theme-showcase` don't use it. npm 7+ installs required peers automatically, so an app that uses only
`file-uplink` and has no service worker still gets `@angular/service-worker` in `node_modules` and
`package-lock.json`. It never reaches the bundle (separate entry points, `"sideEffects": false`), but
it's an unused dependency.

Out of scope: `@angular/router`, which is also used only by `application-updates`, stays required
because almost every app has it.

## Implementation steps

1. **Mark the peer optional.** In `projects/ng-bricks/package.json`, keep
   `"@angular/service-worker": "^22.0.0"` in `peerDependencies` (it still constrains the version
   when it is installed) and add:

   ```json
   "peerDependenciesMeta": {
     "@angular/service-worker": { "optional": true }
   }
   ```

   `sync-version.mjs` rewrites this file during release, but it parses and re-serialises the whole
   object, so the new key survives. Check this by running `npm run version:sync` locally and
   confirming that only the formatting stays the same (then discard any version change).

2. **Confirm the guard against a missing package.** Make sure no entry point other than
   `application-updates` imports `@angular/service-worker`, directly or through a shared file
   (`grep -rn "service-worker" projects/ng-bricks --include=*.ts`). Today only `sw-update.service.ts`
   and its spec files import it directly.

   **Found while implementing:** `theme-showcase` imported `APPLICATION_UPDATES_SHOW_DEMO_MESSAGE`
   from `@lingo-daily/ng-bricks/application-updates`, so it pulled in `@angular/service-worker`
   indirectly. The issue's table missed this. Fix: the constant now lives in
   `projects/ng-bricks/messaging/src/messaging.constants.ts`, is exported from
   `@lingo-daily/ng-bricks/messaging`, and is re-exported from `application-updates` so that
   existing imports keep working. `theme-showcase` and its spec import it from `messaging`.

3. **Document the requirement.** In `projects/ng-bricks/README.md`:
   - Under `### ApplicationUpdates` → `#### Prerequisites` (around line 120), add a bullet saying that
     the app must install `@angular/service-worker` (`ng add @angular/pwa` or
     `npm install @angular/service-worker`), because it is an optional peer of the package.
   - Near the install instructions under `### FileUplink` (around line 36), optionally add one line
     saying that `@angular/service-worker` is only needed for `application-updates`.

4. **Build the library.** Run `npm run build` (`ng build`) and check that
   `dist/ng-bricks/package.json` contains `peerDependenciesMeta` with the optional flag. ng-packagr
   copies the manifest, so it should be there.

5. **Check the acceptance criterion in a fresh app** (manual check, not committed):
   - `npm pack` the built `dist/ng-bricks` into the scratchpad.
   - Create a throwaway Angular 22 app without `@angular/service-worker`, install the tarball, and
     confirm that `node_modules/@angular/service-worker` is absent and `package-lock.json` doesn't
     mention it.
   - Import `FileUplink` from `@lingo-daily/ng-bricks/file-uplink` in that app and run `ng build`.
     The build must succeed.
   - If needed, use the `angular-local-packages` skill for linking issues.

6. **Run the tests.** Run `npm test` to make sure nothing else changed.

7. **Ship.** Commit as `LIB-18 Make @angular/service-worker an optional peer dependency`, open a PR
   from this `fix/*` branch and link both LIB-18 and GitHub #13 (`Closes #13`) in the PR body. The
   release bot publishes a patch version after the merge.

## Progress notes

- 2026-12-17: Created LIB-18 from GitHub #13 and moved it to In Progress. Created the branch and
  wrote this plan. No code changes yet.
- 2026-12-17: Implemented steps 1–6.
  - `peerDependenciesMeta` added. `npm run version:sync` keeps it, and the built
    `dist/ng-bricks/package.json` has it.
  - Constant moved to `messaging` (see step 2). In the built FESM bundles, only
    `application-updates` imports `@angular/service-worker`.
  - README: added a note on the optional peer under "Components", a new ApplicationUpdates
    prerequisite, and both export locations for the demo constant. The README wasn't
    Prettier-clean on `main`, so I left its formatting alone. The changed TS files are Prettier-formatted.
  - `npm run build` passes, and `ng test` passes 76/76.
  - Fresh-app check: I packed the library into a new Angular 22 app (`ng new`) and installed it.
    `@angular/service-worker` is not installed and isn't in `package-lock.json`, while `material`
    and `cdk` are. An app using `FileUplink` and `ThemeShowcase` builds. The only warning is the
    default 500 kB initial-bundle budget, caused by ThemeShowcase's Material modules.
  - Left: step 7 (PR, `Closes #13`). Use `/curtail`.
