#!/usr/bin/env node
import { mkdir, readdir, readFile, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import * as z from "zod/v4";

const server = new McpServer(
  {
    name: "notes-mcp",
    version: "1.0.0",
  },
  {
    instructions:
      "Notes server: save_note writes, get_notes lists, get_note reads, delete_note removes .txt files in notes/.",
  },
);

/** Project notes/ directory (next to build/), independent of process.cwd() — Claude Desktop often uses cwd = "/". */
const NOTES_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "notes",
);

server.registerTool(
  "save_note",
  {
    description:
      "Saves a note as a .txt file in notes/. Creates the folder if it does not exist.",
    inputSchema: {
      title: z.string().describe("Note title (used as the .txt filename)"),
      content: z.string().describe("Note content to save"),
    },
  },
  async ({ title, content }) => {
    await mkdir(NOTES_DIR, { recursive: true });
    const safeBase =
      path.basename(title.trim().replaceAll(/[/\\]/g, "_")) || "note";
    const filePath = path.join(NOTES_DIR, `${safeBase}.txt`);
    await writeFile(filePath, content, "utf8");
    return {
      content: [
        {
          type: "text",
          text: `Saved note: ${filePath}`,
        },
      ],
    };
  },
);

server.registerTool(
  "get_notes",
  {
    description: "Returns .txt filenames from the notes/ folder.",
  },
  async () => {
    let names: string[];
    try {
      const all = await readdir(NOTES_DIR);
      names = all.filter((n) => n.endsWith(".txt"));
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        names = [];
      } else {
        throw err;
      }
    }

    const text = names.length === 0 ? "No notes." : names.join("\n");

    return {
      content: [{ type: "text", text }],
    };
  },
);

server.registerTool(
  "get_note",
  {
    description: "Reads a note from a .txt file in notes/.",
    inputSchema: {
      title: z.string().describe("Note title to read"),
    },
  },
  async ({ title }) => {
    const safeBase =
      path.basename(title.trim().replaceAll(/[/\\]/g, "_")) || "note";
    const filePath = path.join(NOTES_DIR, `${safeBase}.txt`);
    let text: string;
    try {
      text = await readFile(filePath, "utf8");
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        text = "Note not found.";
      } else {
        throw err;
      }
    }
    return {
      content: [
        {
          type: "text",
          text,
        },
      ],
    };
  },
);

server.registerTool(
  "delete_note",
  {
    description: "Deletes a note (.txt file) from notes/.",
    inputSchema: {
      title: z.string().describe("Note title to delete"),
    },
  },
  async ({ title }) => {
    const safeBase =
      path.basename(title.trim().replaceAll(/[/\\]/g, "_")) || "note";
    const filePath = path.join(NOTES_DIR, `${safeBase}.txt`);
    let text: string;
    try {
      await unlink(filePath);
      text = `Deleted note: ${filePath}`;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        text = "Note not found.";
      } else {
        throw err;
      }
    }
    return {
      content: [
        {
          type: "text",
          text,
        },
      ],
    };
  },
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("[notes-mcp] Server listening on stdio");
}

main().catch((error) => {
  console.error("[notes-mcp] Fatal error:", error);
  process.exit(1);
});
