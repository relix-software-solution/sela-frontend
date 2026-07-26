export class PortalAccessError extends Error {
  constructor(message: string) {
    super(message);

    this.name = "PortalAccessError";
  }
}
