# Arcturus Remake UI

Static presentation for a private reference library. GitHub Pages serves only the interface and pinned JavaScript dependencies. Images, models, catalogs, research documents, credentials and filesystem configuration remain on the owner's computer.

The published UI connects to the local companion at `http://127.0.0.1:8899`. It only displays files registered by that companion. If the companion or source is unavailable, the interface remains available and its media areas stay empty. A browser may request local-network permission on first use. No automatic folder scanning or remote fallback is performed.

Build: `npm ci --ignore-scripts` followed by `node build-pages.mjs`. Deploy `pages-dist` with the included GitHub Pages workflow. The normal local UI uses the same source without the published-shell marker. Local server code, access configuration and operational records are maintained outside this public repository.

Top-level game navigation preserves the Arcturus archive and opens the DK4 walkthroughs in the same window. DK4 reads registered guide and portrait metadata from the private companion's `/api/game/dk4` endpoint. Pinned PDF.js renders one page at a time with page navigation and a readable text alternative; switching documents cancels the previous load and destroys its renderer. The public build includes PDF.js code, fonts, CMaps and its license; guide PDFs and extracted game artwork remain on the companion.

DK4 artwork navigation includes characters, cities, event backgrounds, ships, items, and UI/maps. Original-only subjects show an explicit unregistered remake slot. Shared artwork is loaded per category from `/api/game/dk4/artwork/{category}` and reused until the user refreshes the library. Search, category/status filters, pagination and image-version selection survive detail navigation and deep reload. The detail view provides registered source downloads and companion-supplied replacement paths; the interface does not upload or generate art. Byte-identical source copies remain unregistered, while concept selection, history, and user approval retain separate meanings.
