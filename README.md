# Spendwise

A responsive personal expense tracker built with HTML, CSS and JavaScript.

## Open the app

Open `index.html` in a modern browser. For a consistent local storage origin, you can also run a local server from this folder with `python -m http.server 8000` and open `http://localhost:8000`.

## Features

- Add, edit, categorize and delete expenses.
- Select a month to see spending totals, transaction counts and category breakdowns.
- View a six-month spending chart and compare spending with the previous month.
- Filter transactions by category.
- Keep expenses in the browser's local storage. Data is specific to the browser and origin.
- Explore with sample data, then use **Remove samples** to clear unedited examples.

Amounts are displayed in US dollars. The app has no account or server-side synchronization.

## Tests

With Node.js installed, run `node tests.cjs` from this folder. The tests exercise application logic using a simulated document and local storage.
