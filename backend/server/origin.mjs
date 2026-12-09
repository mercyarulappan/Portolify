export function isSameOriginRequest(request, publicUrl) {
  const origin = request.headers.origin
  if (!origin || !publicUrl) return false
  try {
    return new URL(origin).origin === new URL(publicUrl).origin
  } catch {
    return false
  }
}
