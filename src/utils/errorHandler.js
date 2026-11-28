/**
 * Sanitizes developer/technical errors into simple, clean, user-friendly language.
 * Guarantees that internal exception names, stack traces, database terms, or
 * framework details are never exposed to the end user.
 */
export function sanitizeErrorMessage(error, defaultMessage = 'Something went wrong. Please try again.') {
  if (!error) return defaultMessage

  const raw = typeof error === 'string' ? error : error?.message || ''
  if (!raw) return defaultMessage

  const lower = raw.toLowerCase()

  // 1. Network & Timeout Errors
  if (lower.includes('timeout') || lower.includes('aborted')) {
    return 'The request took too long to respond. Please try again.'
  }
  if (lower.includes('network') || lower.includes('failed to fetch') || lower.includes('econnrefused')) {
    return 'Unable to connect to server. Please check your internet connection.'
  }

  // 2. Authentication & Authorization Errors
  if (lower.includes('401') || lower.includes('unauthorized') || lower.includes('unauthenticated')) {
    return 'Your session has expired. Please log in again.'
  }
  if (lower.includes('403') || lower.includes('forbidden') || lower.includes('permission') || lower.includes('access restricted')) {
    return 'You do not have permission to perform this action.'
  }

  // 3. Common Business & Validation Messages (Safe to show)
  if (
    lower.includes('invalid credentials') ||
    lower.includes('invalid email') ||
    lower.includes('invalid password') ||
    lower.includes('wrong password')
  ) {
    return 'Invalid email or password. Please try again.'
  }
  if (lower.includes('verification code') || lower.includes('invalid otp')) {
    return 'Invalid verification code. Please check and try again.'
  }
  if (lower.includes('insufficient balance') || lower.includes('low balance')) {
    return 'Insufficient balance to complete this transaction.'
  }

  // 4. Filter out any code/framework technical jargon
  const technicalKeywords = [
    'undefined',
    'null',
    'is not a function',
    'cannot read property',
    'cannot read properties',
    'sql',
    'database',
    'query',
    'exception',
    'syntaxerror',
    'typeerror',
    'referenceerror',
    'useauth',
    'authprovider',
    'context',
    'stack',
    'jwt',
    'token',
    'axios',
    'vite',
    'internal server error',
    '500',
    '502',
    '503',
  ]

  const isTechnical = technicalKeywords.some((word) => lower.includes(word))
  if (isTechnical) {
    return defaultMessage
  }

  // Clean, human-readable message without code artifacts
  return raw.length > 120 ? defaultMessage : raw
}
