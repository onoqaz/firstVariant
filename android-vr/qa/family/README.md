# Independent browser QA (W45)

This suite runs real UI with explicit fixturing at the initial diagnosis stage, not pre-filled proof. It is a first migration of the expensive sequential route, not a claim that all 25 customer jobs or 91 full-campaign assertions are now independently covered.

## Docker Compose

From `android-vr/`:
```sh
docker compose up -d --build --wait web
docker compose build qa
docker compose run --rm qa sh -c 'cd /workspace/android-vr/qa && ./node_modules/.bin/playwright test --config family.config.mjs --project light'
docker compose run --rm qa sh -c 'cd /workspace/android-vr/qa && ./node_modules/.bin/playwright test --config family.config.mjs --project ntc'
docker compose run --rm qa sh -c 'cd /workspace/android-vr/qa && ./node_modules/.bin/playwright test --config family.config.mjs --project timing'
```

Or run the same suite without `--project` to schedule the three projects concurrently via two workers inside the QA container. Set `CONTACT_FAMILY_WORKERS=1` if software WebGL resources are constrained. CI can run one project per independent job to avoid software-GPU contention. Keep recording actual wall-clock and per-test durations from the reports, not assumed speedups. Each named invocation writes a standard Playwright JSON report to `$ARTIFACTS/family/<project>/result.json`; aggregate invocation writes `family/all/result.json`. Separate project result directories avoid collisions. Reports include test-local order UID annotations; actual fixture calls check the UID/case alias against the running game's catalog.

| Project | Independently exercised |
|---|---|
| light | Fuse interruption, incorrect competing diagnosis, loaded probe measurements, safety checks, repair and after-repair proof |
| ntc | Both ECT causes, real temperature dragging, independent thermometry/scanner, actual probe voltages and disconnected resistance; debug entity/text/vehicle projection, console capability bounds, unchanged normal save |
| timing | Both UOZ causes via actual scope cursor, known independent TDC, requested versus observed event, independent corroboration, repair and retest in both operating modes |

Every test gets a new Playwright context, uses the actual opt-in `?debug=1` UI and canonical stable order UID. Debug only chooses the starting card. All diagnostics, repairs and control measurements are performed through the real browser. Tests assert no normal XP or normal local save mutation. No simulated state injection for evidence.

The ordinary smoke remains separate: real first order, real 100 XP, stale-tab protection, fresh archive and reload; normal no console object; mobile touch reference and accessibility baseline. The full existing `e2e.mjs` is intentionally unchanged: walks the whole campaign, 3D geometry, economy, archive, unlocks, migrations, exports, and integrations. These independent projects can be run without sequential full QA; strict full proof for a new release remains the policy until additional coverage/CI routing is explicitly verified. Do not remove high-risk or cross-system coverage solely because a new independent scenario exists.
