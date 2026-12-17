# Tree-Mendous Campus

Updated redesign with shared and page-specific stylesheets, JSON-driven team profiles, responsive navigation, catalogue search, citation search, and an interactive campus map.

## Run locally
Because the site loads JSON with `fetch()`, open it through a local web server rather than directly as a file. For example:

```bash
python -m http.server 8000
```

Then visit http://localhost:8000.

## Structure
- `css/global.css` — shared design system, navigation, footer, and base components
- `css/home.css`, `about.css`, `catalogue.css`, `map.css`, `citation.css` — page-specific styles
- `js/` — shared and page-specific behavior
- `data/profiles.json` — team profiles (name, role, image only)
- `data/catalogue.json` — existing tree records and map coordinates
- `data/citations.json` — existing citation records

The campus map artwork is retained as the source of truth. Tree marker hotspots are placed using the existing `mapX` and `mapY` values in `catalogue.json`; the building and pathway positions are not changed.
