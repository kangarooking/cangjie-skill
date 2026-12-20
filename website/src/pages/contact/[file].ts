import { readFile } from "node:fs/promises";
import type { APIRoute } from "astro";
import { contacts } from "@/lib/contacts";

export function getStaticPaths() {
  return contacts.map(({ filename }) => ({ params: { file: filename } }));
}

export const GET: APIRoute = async ({ params }) => {
  const channel = contacts.find((item) => item.filename === params.file);
  if (!channel) return new Response(null, { status: 404 });
  const bytes = await readFile(channel.file);
  return new Response(new Uint8Array(bytes), { headers: { "Content-Type": channel.type } });
};
