import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route';

const note = { id: 'a22b32a0-918b-4c9c-b4cd-dfb0c8389010', message: ' Hello ' };
const insert = vi.fn<typeof fetch>();
const submit = (body: unknown) =>
  POST(
    new Request('https://portfolio.test/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );

beforeEach(() => {
  vi.stubEnv('SUPABASE_URL', 'https://project.test');
  vi.stubEnv('SUPABASE_SECRET_KEY', 'server-key');
  vi.stubGlobal('fetch', insert.mockReset());
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('private note submissions', () => {
  it('inserts only validated fields and returns an empty acknowledgement', async () => {
    insert.mockResolvedValue(new Response(null, { status: 201 }));
    const result = await submit({ ...note, subject: ' ', name: ' A ', created_at: 'fake' });
    expect(result.status).toBe(204);
    expect(await result.text()).toBe('');
    const [url, options] = insert.mock.calls[0];
    expect(String(url)).toBe('https://project.test/rest/v1/portfolio_notes');
    expect(options?.headers).toMatchObject({ apikey: 'server-key', Prefer: 'return=minimal' });
    expect(JSON.parse(String(options?.body))).toEqual({ ...note, message: 'Hello', name: 'A' });
  });

  it.each([
    { message: '   ' },
    { message: 'a'.repeat(401) },
    { id: 'bad' },
    { subject: 5 },
    { email: 'invalid' },
  ])('rejects invalid fields before writing', async (changes) => {
    expect((await submit({ ...note, ...changes })).status).toBe(400);
    expect(insert).not.toHaveBeenCalled();
  });

  it('bounds incoming bytes even without a Content-Length header', async () => {
    expect((await submit({ ...note, extra: 'x'.repeat(8192) })).status).toBe(413);
    expect(insert).not.toHaveBeenCalled();
  });

  it('acknowledges an already committed UUID and hides other database errors', async () => {
    insert.mockResolvedValueOnce(Response.json({ code: '23505' }, { status: 409 }));
    expect((await submit(note)).status).toBe(204);
    insert.mockResolvedValueOnce(
      Response.json({ code: '23503', details: 'private' }, { status: 409 }),
    );
    const failed = await submit(note);
    expect(failed.status).toBe(503);
    expect(await failed.text()).toBe('');
  });
});
