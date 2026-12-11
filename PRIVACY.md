# Privacy & Data Handling Architecture

CatalogGuard is built on a local-first processing model:

- **In-Browser Execution**: Uploaded CSV files are read with the browser `File` / `TextDecoder` APIs and parsed in memory. No CSV contents are transmitted to external servers.
- **No Persistent Sensitive Storage**: Catalog data and edit histories live solely in React in-memory state during the active browser session. Clicking **Reset Session** or closing the tab discards all loaded rows.
- **XSS & Formula Safety**: Cell values are rendered safely via React text binding (no `dangerouslySetInnerHTML`), and exported spreadsheets neutralize leading formula triggers (`=`, `+`, `@`, `\t`, `\r`, non-numeric `-`) by default.
- **No Network Image Probing**: Image URLs are validated syntactically offline; CatalogGuard never fetches external image URLs on the user's behalf.
