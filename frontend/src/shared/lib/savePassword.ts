/** Chrome and Edge only, so TypeScript's DOM types do not have it. */
type PasswordCredentialConstructor = new (data: {
  id: string;
  password: string;
  name?: string;
}) => Credential;

/**
 * Asks the browser to keep the password; the browser shows its own "save password?" question, which no page can
 * skip. Call it once the bank has accepted the password. Firefox and Safari have no such request: they offer to
 * save by themselves, from the autocomplete hints of the fields.
 */
export async function savePassword(email: string, password: string, name: string): Promise<void> {
  const { PasswordCredential } = window as { PasswordCredential?: PasswordCredentialConstructor };
  if (!PasswordCredential) {
    return;
  }

  try {
    await navigator.credentials.store(new PasswordCredential({ id: email, password, name }));
  } catch {
    // Saving is a convenience: the client is registered and logged in without it.
  }
}
