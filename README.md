# PantryChef

Scan. Cook. Save. Zero Waste.

PantryChef is a local-first kitchen assistant for keeping an ingredient inventory, reviewing ingredients from a photograph and finding recipes that use food you already have.

![PantryChef kitchen dashboard in Demo Mode](docs/dashboard.png)

## Where the recipes come from

With a Gemini key configured, the generator sends your selected ingredients and preferences to Google through the Express backend. The model writes up to three recipes. Dashboard picks and demo results come from the bundled recipe collection. Saved recipes reopen the copy in your browser.

Built with React, Vite, TypeScript, Tailwind CSS, Framer Motion, Express, Zod and the official Google Gen AI SDK.

## Run locally

Use Node.js 24.14 or newer. From this directory, run:

```sh
npm install
npm run dev
```

Open [PantryChef on localhost](http://localhost:5173). Vite serves the interface on port 5173 and forwards `/api` requests to Express on port 3001. Ctrl+C stops both processes.

### Try the demo

The API starts in **Demo Mode** when no Gemini key is configured. A new browser workspace starts with 12 sample pantry entries. Try **Recipe generator → Italian → Generate recipes**, open *Garden spinach pasta*, then save or pin it. Open **Saved recipes** to find it again after refreshing.

For the scanner, select a JPEG, PNG or WebP up to 5 MB. **Run sample scan** returns a fixed list for demonstrating the review screen. Edit the names and quantities, remove unwanted rows and confirm the addition. **Reset demo** restores the seed pantry and clears this browser’s recipe history, pins and saved recipes after confirmation.

### Enable live Gemini

1. Copy `.env.example` to `.env` in the project root.
2. Set `GEMINI_API_KEY` to your Google Gemini API key.
3. Restart the server and reload the app.

The server defaults to `gemini-3.8-flash`. Override `GEMINI_MODEL` with a model available to your account that supports image input and structured output. The backend uses the official `@google/genai` Interactions API, requests JSON matching a schema and validates the response with Zod. The scanner sends the chosen photograph to Google when you request a live scan. Recipe requests send the supplied inventory and preferences. API errors appear in the interface. [Google model documentation](https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash)

## Ingredient selection, shopping and languages

The generator starts with an empty selection. Type ingredients, use **Add ingredients from photo** to review a scan for this request, or explicitly select pantry chips. Photo ingredients added in the generator stay with that request. The standalone scanner still lets you add ingredients to pantry.

**Include recipes that need extra ingredients** allows complementary ingredients and shows shopping searches for missing foods on Blinkit and Instamart. These links open the store website, where availability and delivery depend on location. Turn it off to request recipes using only the supplied ingredients and water.

Choose English, Hindi, Bengali, Tamil, Telugu, Marathi, Spanish or French for Gemini recipe content and cooking instructions. The app controls remain in English. Demo recipes are available in English. Existing saved recipes preserve their original language.

Recipe cards show estimated calories and protein. New Gemini recipes and the bundled collection include calories, protein, carbohydrates, fat and fiber per serving. Older saved recipes retain their existing nutrition text. All values are estimates.

## Features

| Area | Behavior |
| --- | --- |
| Dashboard | Live pantry, expiry and saved counts, ranked recipe picks, quick actions and a dated use-it-soon list. |
| Pantry | Add, edit, search, filter and delete ingredients with quantities, units and optional expiry dates. |
| Scanner | Drag and drop, file picker, mobile camera capture where supported, preview, editable results and confirmation. |
| Generator | Select pantry entries or enter ingredients manually. Set cuisine, diet, cooking time, servings and difficulty. Results include up to three recipes. |
| Recipe details | Ingredient checklist, missing items, cooking instructions, timing, per-serving nutrition estimates and food-waste tips. Copy or share the full recipe. |
| Collection | Save, pin, search, filter, remove and revisit recipes. The 100 most recent generated recipes remain in local history. |

The expiry window includes today and the next three calendar days in the user's timezone. Items dated before today are excluded from available ingredients. Dates are entered by the user. Scanner quantities start as editable placeholders. Confidence labels refer to ingredient recognition.

## Architecture

- `src/pages` and `src/components` contain the React screens and shared interface elements.
- `src/context`, `src/hooks` and `src/services` manage local kitchen state, navigation and API access.
- `src/types` defines shared Zod contracts and TypeScript types. `src/data` contains the sample inventory and recipe collection.
- `server/routes`, `server/services` and `server/middleware` handle validation, Gemini calls, upload limits, request deadlines and errors.
- `public/images` includes bundled food photography and credits. The application also serves its fonts locally.

| Endpoint | Request | Response |
| --- | --- | --- |
| `GET /api/health` | None | Status and configured mode. |
| `POST /api/scan` | Raw image bytes with matching JPEG, PNG or WebP Content-Type | Source and editable detections. |
| `POST /api/recipes/generate` | JSON matching the shared preferences schema | Source and up to three validated recipes. |

## Verification

```sh
npm run typecheck
npm run build
npm test
npx playwright install chromium
npm run test:browser
```

The browser suite expects Demo Mode and starts the development servers if needed. To use an installed Google Chrome on Windows, set `$env:BROWSER_CHANNEL='chrome'` in PowerShell before running the browser suite.

Checks performed during implementation:

- TypeScript and the Vite production build completed successfully.
- Eleven backend and SDK contract tests passed. They covered input validation, expiry exclusion, filters, servings, missing ingredients, scan labeling, file restrictions, SDK image serialization and rejection of malformed model output.
- Five Chrome browser scenarios passed using deterministic API fixtures. They exercised pantry creation, editing, deletion and persistence, generating and saving a recipe, pinning and history, scan review and confirmation, photo ingredient request scoping, shopping links, nutrient display, mobile navigation and responsive widths of 390, 768 and 1440 pixels.
- The health endpoint returned `{"status":"ok","mode":"Demo"}`. SDK behavior was tested with local fixtures. A separate live check using gemini-3.5-flash-lite returned one recipe and seven ingredient detections from the bundled harvest photo. Recognition accuracy was not graded.

## Production build

```sh
npm ci
npm run build
npm start
```

Express serves the built frontend and API together on [port 3001](http://127.0.0.1:3001). Set `PORT` to change the listening port and `HOST` to choose the bind address. The default is loopback. Configure secrets through your host environment. The Vite development proxy uses port 3001.

## Limitations and next improvements

Kitchen data belongs to the current browser profile and origin. Clearing site storage clears that kitchen. Native camera capture and system sharing depend on browser support. Sharing falls back to copying the recipe text.

Demo generation searches five predefined plant-based recipes. Combinations outside that collection can return no matches. Demo matching uses ingredient names and does not convert pantry units or check stock sufficiency. AI nutrition values are estimates. Review detections, ingredients and dietary suitability before cooking.

For the next iteration, add ingredient aliases and unit conversion to improve matching, then add export/import for pantry backups. Before opening a hosted instance to public traffic, add account-level access controls and Gemini usage quotas.

