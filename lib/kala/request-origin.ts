import type { NextRequest } from 'next/server'

export function isSameOriginRequest(request: NextRequest) {
  const origin = request.headers.get('origin')
  if (!origin) return true

  try {
    const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim()
    const forwardedProtocol = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim()
    const requestHost = forwardedHost || request.nextUrl.host
    const requestProtocol = forwardedProtocol || request.nextUrl.protocol.replace(':', '')
    return new URL(origin).origin === new URL(`${requestProtocol}://${requestHost}`).origin
  } catch {
    return false
  }
}
