# AccessLens

AccessLens is a small web accessibility scanner. Enter a public website URL and it runs axe-core on the rendered page. It shows detected violations, the affected HTML and related guidance, plus checks that need a person to review them. After a scan, open the statistics page for an overview of the findings.

This version implements **static analysis only**. Dynamic interaction testing, AI explanations, saved reports and re-testing are future work. Automated checks do not cover every accessibility issue; manual testing is still needed.

## Run the project

Install Node.js, then open a terminal in this folder:

```sh
npm install
npx playwright install chromium
npm run dev
```

Open http://localhost:3000. The scanner prefers Playwright Chromium and can also use an installed Google Chrome or Microsoft Edge. The target website must be publicly accessible and reachable from the computer running the server.

## How to explain the code

1. `app/page.js` displays the URL form and sends it to the API. It displays the response, including errors and checks needing review, and keeps the latest scan in the current browser tab.
2. `app/api/scans/route.js` checks the address, opens a browser with Playwright and loads the page. `AxeBuilder` runs axe-core against the rendered page. The API converts axe results into a simpler format for the page and closes the browser.
3. `lib/url-safety.js` checks URLs and blocks common private and local network addresses. Browser requests and redirects are checked too.
4. `app/stats/page.js` reads that scan and groups its findings to show an overview. It does not perform another scan.
5. `app/globals.css` contains the page styles. `app/layout.js` supplies the shared HTML layout.

Each violation represents an affected element, so one axe rule can produce several findings. The WCAG references and guidance come from axe-core, not AI. Incomplete checks are not confirmed violations.

## Limitations

This prototype scans one page per request and does not log in. The latest report is held only in the current browser tab and is not saved to a database. Some content may need interaction or a manual check to be assessed. URL checks reduce risk but cannot prevent DNS rebinding: do not expose this prototype as a public scanning service without network isolation and further security controls.
