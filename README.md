# ecoMATCH

Interactive German landing page for environmental surveys, field mapping and project matching. The site runs as static HTML, CSS and JavaScript with no build step or external runtime dependencies.

## Run locally

From the repository root, start an HTTP server.

```sh
python3 -m http.server 8080
```

Open [localhost:8080](http://localhost:8080/). On Windows, use `py -m http.server 8080`. Loading the file directly from disk can prevent JavaScript modules from loading.

## Deployment

Serve the repository root over HTTPS on a static host. Preserve the paths for fonts, scripts and images. Keep the repository private unless rights to distribute the brand assets and campaign photos have been cleared.

## Data and scope

The region map, matching demonstration and sample results are illustrative. No live marketplace, accounts, payments, email service or analytics are connected. Search details stay in the browser. The terrain is an original 3D illustration and the map is schematic. Neither supplies real survey data.

The original ecoMATCH logo and the two campaign portraits come from the supplied brand materials. The forest backdrop was generated for this design. License texts for the bundled fonts are included under `fonts/`.
