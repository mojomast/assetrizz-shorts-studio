// Create polls a running project twice a second. Version snapshots (a full
// episode and creative bible each) are most of that payload and the pollers only
// read their labels, so progress polls carry the labels without the snapshots.
export const isProgressPoll = (req, url) => req.method === 'GET'
  && /^\/api\/creative\/projects\/[^/]+$/.test(url.pathname) && url.searchParams.has('sinceActivity');

export function trimVersions(body) {
  const versions = body?.project?.versions;
  if (!Array.isArray(versions)) return body;
  const slim = versions.map(({ episode, creative, creativeSummary, ...label }) => label);
  return { ...body, project: { ...body.project, versions: slim } };
}

export function slimPoll(res) {
  let status = 200, headers = {};
  return {
    writeHead(code, sent = {}) { status = code; headers = sent; },
    setHeader: (name, value) => res.setHeader(name, value),
    end(raw) {
      const body = status === 200 ? JSON.stringify(trimVersions(JSON.parse(raw))) : raw;
      res.writeHead(status, { ...headers, 'Content-Length': Buffer.byteLength(body) });
      res.end(body);
    },
  };
}
