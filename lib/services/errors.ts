/** Business error carrying an i18n message key (safe to show to users). */
export class ServiceError extends Error {
  constructor(
    public key: string,
    public status = 400,
    public fieldErrors?: Record<string, string>,
  ) {
    super(key);
  }
}
