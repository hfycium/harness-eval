# Mac v2 package read-only verification

Source: user follow-up report, 2026-12-16. This records the supplied verification summary; it is not a captured raw terminal transcript.

| Product / arm | SHA checks | Transfer manifest |
| --- | ---: | ---: |
| WorkBuddy control | 5/5 OK | 6 entries matched |
| WorkBuddy target-revision | 5/5 OK | 6 entries matched |
| Doubao Work control | 5/5 OK | 6 entries matched |
| Doubao Work target-revision | 5/5 OK | 6 entries matched |
| Yuanbao Web control | 5/5 OK | 6 entries matched |
| Yuanbao Web target-revision | 5/5 OK | 6 entries matched |

Total: 30 package payload SHA-256 checks passed; each of six transfer manifests matched all six declared file entries and their sizes/hashes. The first verification attempt hit a local locale error; setting `LC_ALL=C` and repeating the read-only checks passed.

No product UI was opened, no conversation was created, no file was uploaded, and no product task was submitted. `submitted_tasks=0`. All six arms remain unauthorized.
