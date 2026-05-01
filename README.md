# notes-mcp

A small [Model Context Protocol](https://modelcontextprotocol.io) server over stdio (Node.js / TypeScript). Personal learning project: wiring up MCP from scratch and exposing tools to a host (e.g. Cursor, Claude Desktop).

Notes are plain `.txt` files under `notes/`, resolved next to the built server entrypoint (not relative to `process.cwd()`).

**Tools:** `save_note`, `get_notes`, `get_note`, `delete_note`.

## Run

```bash
npm install
npm run build
node build/index.js
```

Point your MCP client at this command (stdio transport).

## Stack

`@modelcontextprotocol/sdk`, Zod for input schemas, TypeScript, Node ESM.
