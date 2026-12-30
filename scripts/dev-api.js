// A listener on port 4000 can be an older API or a different service.
export async function checkApi(base, request = fetch) {
  const get = (path, options) => request(`${base}/${path}`, {
    signal: AbortSignal.timeout(3000),
    redirect: "error",
    ...options,
  });
  const origins = Array.from({ length: 11 }, (_, i) => 8080 + i)
    .flatMap(port => ["localhost", "127.0.0.1"].map(host => `http://${host}:${port}`));

  await Promise.all(origins.map(async origin => {
    const response = await get("auth/csrf", {
      method: "OPTIONS",
      headers: {
        Origin: origin,
        "Access-Control-Request-Method": "PUT",
        "Access-Control-Request-Headers": "authorization,content-type,x-csrf-token",
      },
    });
    const allowed = response.headers.get("access-control-allow-headers")?.toLowerCase().split(/,\s*/);
    if (!response.ok || response.headers.get("access-control-allow-origin") !== origin ||
        response.headers.get("access-control-allow-credentials") !== "true" ||
        !response.headers.get("access-control-allow-methods")?.split(/,\s*/).includes("PUT") ||
        !["authorization", "content-type", "x-csrf-token"].every(h => allowed?.includes(h))) {
      throw new Error(`API preflight failed for ${origin}. Stop the incompatible API and restart npm run dev.`);
    }
  }));

  for (const [path, key] of [["public/site-content", "content"], ["public/partner-properties", "rows"], ["public/hospitality", "collections"]]) {
    const origin = "http://localhost:8081";
    const response = await get(path, { headers: { Origin: origin } });
    if (!response.ok) throw new Error(`API ${path} returned HTTP ${response.status}. Check database migrations and API logs.`);
    const body = await response.json();
    if (response.headers.get("access-control-allow-origin") !== origin ||
        response.headers.get("access-control-allow-credentials") !== "true" ||
        !(key === "rows" ? Array.isArray(body?.rows) : body?.[key] && typeof body[key] === "object")) {
      throw new Error(`Incompatible response from ${path}. Check the API URL and CORS configuration.`);
    }
  }
}
