---
name: extract-telugu-calendar
description: Extract a Telugu calendar month from a user-provided image into the festival JSON files used by this project.
---

# Extract a Telugu calendar month

1. Inspect the provided image locally. Read the month, year, all daily tithis and the calendar's festival list. Enlarge cropped portions if necessary; delete temporary crops afterwards. Do not send the image to an external service.
2. Check `assets/te_festivals<year>.json` and the existing schema before editing. Transcribe the image rather than calculating dates or guessing unreadable text. If a date, festival, or tithi is unclear, tell the user and request a clearer image or clarification. Include only observances supported by the image and do not invent entries.
3. Prepare a UTF-8 JSON array with one record for each calendar day. Use the existing fields: `date` with a parenthesized ISO date, `Thidi`, `year`, `festivals` as an array, and `category`. Include English in an optional `en` object with `Thidi`, `year`, and `festivals` so both languages can be reviewed together. Preserve festival order, count, dates, and source timings. Follow the existing Telugu formatting; a day without a listed festival has an empty `festivals` array. Do not invent entries or timings.
4. Review the transcription against the image, including leap days and festival dates. Do not silently overwrite the user's existing year data. Save the reviewed month JSON to a temporary file outside the asset input pattern.
5. From the repository root, run `pwsh -NoProfile -File .\scripts\import-festival-month.ps1 -MonthFile <path> -Year <year> -Month <month>`. The script validates completeness and rejects overlapping dates; resolve overlaps with the user rather than overwriting them.
6. Never replace existing reviewed Telugu or English translations without the user's approval.
7. If creating a new Telugu yearly file, add a matching exception to `.gitignore` so it can be tracked. Run `pwsh -NoProfile -File .\scripts\merge-festivals.ps1` to regenerate the app's `assets/festivals.json`. The merge preserves and validates embedded English sections; the generated file is normally Git-ignored.
8. Verify the year file and merged data contain the reviewed entries exactly once, preserve existing data, and report any omitted or uncertain information. The helper script imports reviewed JSON; it does not perform OCR or extract text from the image.
