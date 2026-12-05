# atf-rag

## At a glance

Retrieval ranks bounded excerpts from committed Git blobs and returns relative paths, SHA-256 digests and line ranges. LangGraph carries the native verdict.

## Operational boundary

Generated outputs, private paths and Git links stay outside retrieval. Replay checks the source commit and evidence inventory before and after the native check.

## Inspect the implementation

- [Module source](src/index.ts)
- [Git source filter](src/git-sources.ts)
- [Project guide](../docs/RAG.md)
