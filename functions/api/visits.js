const headers = {'Cache-Control':'no-store'};
export async function onRequest({request, env}) {
  const url = new URL(request.url);
  const kind = request.headers.get('X-Visit');
  const write = request.method === 'POST';
  if (write) {
    if (!['conceptxjobs.pages.dev','localhost','127.0.0.1'].includes(url.hostname) ||
        request.headers.get('Origin') !== url.origin || !['first','return'].includes(kind))
      return new Response(null, {status:403, headers});
  } else if (request.method !== 'GET') return new Response(null,{status:405,headers});
  try {
    const stmt = write ? env.COUNTS.prepare(
      'UPDATE traffic SET visits=visits+1, visitors=visitors+? WHERE id=1 RETURNING visits, visitors, since'
    ).bind(kind === 'first' ? 1 : 0) : env.COUNTS.prepare('SELECT visits, visitors, since FROM traffic WHERE id=1');
    const result = await stmt.first();
    if (result) return Response.json(result,{headers});
  } catch {
    // Database outages should leave the static site usable.
  }
  return new Response(null,{status:503,headers});
}
