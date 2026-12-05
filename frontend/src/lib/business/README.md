# Alaichi Business & Batch Economics Persistence

This module stores commercial batch records, expenses, invoices, payments, and business settings in `frontend/data/business/store.json` using a serialized write queue and atomic temp-file rename.

## Deployment Note

Local JSON-file persistence is intended only for single-instance hackathon/demo operation. A production deployment requires a persistent database/storage layer with regular backups and multi-instance concurrency control.
