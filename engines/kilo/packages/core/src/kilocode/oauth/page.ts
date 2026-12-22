export * as KiloOauthCallbackPage from "./page"

import { OauthCallbackPage, type CallbackPageOptions } from "../../oauth/page"

const EXPERT_AGENT_MARK = `<svg class="wordmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" aria-label="Expert Agent" role="img"><rect x="4" y="4" width="92" height="92" rx="18" stroke="currentColor" stroke-width="6"/><text x="50" y="64" text-anchor="middle" fill="currentColor" font-family="system-ui, sans-serif" font-size="40" font-weight="800">EA</text></svg>`

function brand(page: string) {
  return page.replace(/<svg class="wordmark"[\s\S]*?<\/svg>/, EXPERT_AGENT_MARK).replaceAll("OpenCode", "Expert Agent")
}

export function success(options?: CallbackPageOptions) {
  return brand(OauthCallbackPage.success(options))
}

export function error(detail: string, options?: CallbackPageOptions) {
  return brand(OauthCallbackPage.error(detail, options))
}
