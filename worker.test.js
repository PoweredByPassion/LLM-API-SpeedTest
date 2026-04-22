import { describe, test, expect, beforeAll, afterAll } from 'vitest';
import { Miniflare } from 'miniflare';

describe('Worker fetch handler', () => {
  let mf;
  let worker;

  beforeAll(async () => {
    mf = new Miniflare({
      modules: true,
      scriptPath: './worker.js',
      compatibilityDate: '2024-04-14',
    });
    worker = await mf.getWorker();
  });

  afterAll(async () => {
    await mf.dispose();
  });

  // --- OPTIONS CORS ---
  test('OPTIONS returns CORS headers with empty body', async () => {
    const res = await worker.fetch('http://localhost/proxy', { method: 'OPTIONS' });
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(res.headers.get('Access-Control-Allow-Methods')).toBe('GET, POST, OPTIONS');
    expect(res.headers.get('Access-Control-Allow-Headers')).toBe('*');
    expect(res.headers.get('Access-Control-Max-Age')).toBe('86400');
    const body = await res.text();
    expect(body).toBe('');
  });

  // --- Root path ---
  test('GET / returns HTML page with correct content type', async () => {
    const res = await worker.fetch('http://localhost/');
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('text/html');
    const body = await res.text();
    expect(body).toContain('LLM API Speed Test');
  });

  // --- /proxy POST ---
  test('POST /proxy without X-Target-Url returns 400', async () => {
    const res = await worker.fetch('http://localhost/proxy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'test', messages: [] }),
    });
    expect(res.status).toBe(400);
    const body = await res.text();
    expect(body).toContain('Missing X-Target-Url');
  });

  test('POST /proxy forwards request and strips sensitive headers', async () => {
    const res = await worker.fetch('http://localhost/proxy', {
      method: 'POST',
      headers: {
        'X-Target-Url': 'https://httpbin.org/post',
        'X-Provider': 'test-provider',
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test-key',
      },
      body: JSON.stringify({ test: 'data' }),
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    const json = await res.json();
    const forwardedHeaders = json.headers || {};
    expect(forwardedHeaders['X-Target-Url']).toBeUndefined();
    expect(forwardedHeaders['X-Provider']).toBeUndefined();
    expect(forwardedHeaders['Origin']).toBeUndefined();
    expect(forwardedHeaders['Referer']).toBeUndefined();
    // Host is set by the target server itself, not forwarded from client
  });

  // --- /proxy GET ---
  test('GET /proxy without X-Target-Url returns 400', async () => {
    const res = await worker.fetch('http://localhost/proxy', { method: 'GET' });
    expect(res.status).toBe(400);
    expect(await res.text()).toContain('Missing X-Target-Url');
  });

  test('GET /proxy forwards request and removes Content-Type', async () => {
    const res = await worker.fetch('http://localhost/proxy', {
      method: 'GET',
      headers: {
        'X-Target-Url': 'https://httpbin.org/get',
        'X-Provider': 'test',
        'Content-Type': 'application/json',
        'Authorization': 'Bearer key',
      },
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    const json = await res.json();
    const forwardedHeaders = json.headers || {};
    expect(forwardedHeaders['Content-Type']).toBeUndefined();
    expect(forwardedHeaders['X-Target-Url']).toBeUndefined();
    expect(forwardedHeaders['X-Provider']).toBeUndefined();
  });

  // --- Proxy error handling ---
  test('POST /proxy to unreachable URL returns 500 with error JSON', async () => {
    const res = await worker.fetch('http://localhost/proxy', {
      method: 'POST',
      headers: {
        'X-Target-Url': 'https://0.0.0.0:1/impossible',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ test: true }),
    });
    expect(res.status).toBe(500);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(res.headers.get('Content-Type')).toContain('application/json');
    const json = await res.json();
    expect(json.error).toContain('Proxy Failed');
  });

  // --- 404 ---
  test('GET /unknown-path returns 404', async () => {
    const res = await worker.fetch('http://localhost/unknown-path');
    expect(res.status).toBe(404);
    expect(await res.text()).toBe('Not found');
  });

  // --- CORS headers on proxy response ---
  test('Proxy response preserves target headers and adds CORS', async () => {
    const res = await worker.fetch('http://localhost/proxy', {
      method: 'GET',
      headers: { 'X-Target-Url': 'https://httpbin.org/get' },
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(res.headers.get('Content-Type')).toBeTruthy();
  });
});