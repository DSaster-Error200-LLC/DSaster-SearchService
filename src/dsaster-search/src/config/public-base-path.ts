/**
 * Returns the path prefix a gateway publishes the API under (PUBLIC_BASE_PATH),
 * such as /search, with a leading slash and no trailing one. The gateway strips
 * it, so the app keeps serving from /; the prefix only goes into the URLs given
 * to clients, such as the OpenAPI servers. Undefined when it is not set or "/".
 */
export function getPublicBasePath(
  env: NodeJS.ProcessEnv = process.env,
): string | undefined {
  let path = env.PUBLIC_BASE_PATH?.trim() ?? "";

  while (path.endsWith("/")) {
    path = path.slice(0, -1);
  }

  if (!path) {
    return undefined;
  }

  return path.startsWith("/") ? path : `/${path}`;
}
