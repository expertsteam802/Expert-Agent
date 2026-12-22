type AuthStatus = () => Promise<{ data?: { uts?: { state: string } } } | undefined>

const signedOut = "You are signed out of DevStudio. Run /connect to sign in."
const rejected =
  "DevStudio did not accept your login. It may have expired or been revoked. Run /connect or `expert-agent account login` to sign in again."

/**
 * The message for a failed `/kilo/profile` read. The route answers 401 both when no account is signed in and when
 * the issuer rejected the sign-in, so a 401 asks the auth status which one it was. Any other failure is `unavailable`.
 */
export async function profileFailure(status: number | undefined, auth: AuthStatus, unavailable: string) {
  if (status !== 401) return unavailable
  const result = await auth().catch(() => undefined)
  return result?.data?.uts?.state === "signed_out" ? signedOut : rejected
}
