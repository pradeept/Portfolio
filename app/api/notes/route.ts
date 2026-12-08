import { noteLimits } from '../../../lib/note-limits';

const maxBodyBytes = 8192;
const uuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
// Match the address syntax accepted by the form's HTML email input.
const emailAddress =
  /^[a-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i;

function status(code: number) {
  return new Response(null, { status: code });
}

// reads note from frontend and formats it into Response type
async function readNote(request: Request) {
  if (Number(request.headers.get('content-length')) > maxBodyBytes) return status(413);
  const reader = request.body?.getReader();
  if (!reader) return status(400);
  const buffer = new Uint8Array(maxBodyBytes);
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.length > maxBodyBytes) {
        await reader.cancel();
        return status(413);
      }
      buffer.set(value, size);
      size += value.length;
    }
    const input = JSON.parse(
      new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, size)),
    );
    if (!input || typeof input.id !== 'string' || !uuidV4.test(input.id)) return status(400);
    const fields: Partial<Record<keyof typeof noteLimits, string>> = {};
    for (const field of Object.keys(noteLimits) as (keyof typeof noteLimits)[]) {
      const raw: unknown = input[field];
      if (raw === undefined || raw === null) continue;
      if (typeof raw !== 'string') return status(400);
      const value = raw.trim();
      if (value.length > noteLimits[field] || value.includes('\0')) return status(400);
      if (value) fields[field] = value;
    }
    if (!fields.message || (fields.email && !emailAddress.test(fields.email))) return status(400);
    return { id: input.id, ...fields };
  } catch {
    return status(400);
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json')
    return status(415);
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !key) return status(503);
  const note = await readNote(request);
  if (note instanceof Response) return note;

  try {
    const response = await fetch(new URL('/rest/v1/portfolio_notes', url), {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(note),
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 201) return status(204);
    // The submission UUID is the table's only unique constraint.
    if (response.status === 409 && (await response.json()).code === '23505') return status(204);
    return status(response.status === 429 ? 429 : 503);
  } catch {
    return status(503);
  }
}
