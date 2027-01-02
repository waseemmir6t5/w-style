export function isSameOriginRequest(headers: Headers): boolean {
  const originHeader = headers.get("origin");
  const hostHeader = headers.get("host");
  if (!originHeader || !hostHeader) return false;

  try {
    const origin = new URL(originHeader);
    return (
      (origin.protocol === "http:" || origin.protocol === "https:") &&
      origin.host.toLowerCase() === hostHeader.toLowerCase()
    );
  } catch {
    return false;
  }
}
