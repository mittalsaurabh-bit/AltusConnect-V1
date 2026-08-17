# Altus Connect

Web app for generating Global Export Opportunity reports.

Purchase-manager lead dumps are not stored in git. They are imported into MongoDB from a file kept on the server. See `data/README.md`.

To reclaim disk on a deployed checkout without changing app behavior:

```bash
bash scripts/reclaim-server-space.sh
```
