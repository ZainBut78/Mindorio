export interface Env {
  DB: D1Database;
}

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
} as const;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

export default {
  async fetch(request: Request, _env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/health') {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return json({ error: 'method_not_allowed' }, 405);
      }
      return json({ ok: true, service: 'mindorio-api', time: new Date().toISOString() });
    }

    // Future: POST /brain/answers (anonymous), GET /brain/stats — added with the brain-test engine.
    return json({ error: 'not_found' }, 404);
  },
} satisfies ExportedHandler<Env>;
