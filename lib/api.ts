export function failed(error: string, status = 400) {
  return Response.json({ error }, { status });
}
export function localPost(request: Request, type = "application/json") {
  const site = request.headers.get("sec-fetch-site");
  return (
    (!site || site === "same-origin") &&
    request.headers.get("Content-Type")?.split(";")[0] === type
  );
}
