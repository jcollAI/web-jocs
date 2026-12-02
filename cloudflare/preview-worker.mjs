import { createHash, timingSafeEqual } from 'node:crypto';
import openNext from '../.open-next/worker.js';

const username = 'kivorra';
const headers = {'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow'};
const digest = value => createHash('sha256').update(value).digest();

const previewWorker = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.protocol === 'http:' && !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) {
      url.protocol = 'https:';
      return new Response(null, { status: 308, headers: {...headers, Location: url.href} });
    }
    const password = env.KIVORRA_PREVIEW_PASSWORD;
    if (typeof password !== 'string' || !/^[A-Za-z0-9_-]{24,128}$/.test(password)) {
      return new Response('Preview unavailable', { status: 503, headers });
    }
    const supplied = request.headers.get('Authorization')?.match(/^Basic\s+([A-Za-z0-9+/=]+)$/i)?.[1] ?? '';
    const expected = btoa(`${username}:${password}`);
    if (!timingSafeEqual(digest(supplied), digest(expected))) {
      return new Response('Private Kivorra preview', {
        status: 401,
        headers: {...headers, 'WWW-Authenticate': 'Basic realm="Kivorra preview", charset="UTF-8"'},
      });
    }

    const clean = new Headers(request.headers);
    clean.delete('Authorization');
    const response = await openNext.fetch(new Request(request, {headers: clean}), env, ctx);
    const privateResponse = new Response(response.body, response);
    for (const [key, value] of Object.entries(headers)) privateResponse.headers.set(key, value);
    return privateResponse;
  }
};

export default previewWorker;
