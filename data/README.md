# Purchase manager data (outside git)

Altus Connect reads purchase-manager leads from **MongoDB**, not from files in this repository.

Large CSV/XLSX dumps (700k+ rows) used to live in the repo root and consumed hundreds of megabytes on every clone and server checkout. They are gitignored. Keep the source files on disk (or object storage) and import them when needed.

## Import an existing CSV

The API still accepts a server filesystem path:

```bash
curl -X POST "http://localhost:8000/api/purchase-managers/import-from-path?file_path=/var/lib/altus-connect/data/purchase_managers.csv"
```

Use `append=true` to add another part file without wiping records already in MongoDB:

```bash
curl -X POST "http://localhost:8000/api/purchase-managers/import-from-path?file_path=/var/lib/altus-connect/data/purchase_managers_part7.csv&append=true"
```

Chunked upload from the dashboard (`/api/purchase-managers/upload-chunk` + `process-file`) is unchanged.

## Sample schema

`data/samples/purchase_managers.sample.csv` is a tiny synthetic file with the columns the importer expects. It is for tests and documentation only — not production leads.

## Reclaim disk on a deployed server

From the app root:

```bash
bash scripts/reclaim-server-space.sh
```

The script never touches MongoDB, `.env` files, or application source. If lead dumps are still in the checkout, it moves them to `data/archive/` (gitignored) so a later import is possible.
