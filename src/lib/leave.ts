// Goes to another page by loading it from scratch. Signing in and out must not
// leave anything behind that the router has kept from before.
export function loadPage(path: string): void {
  window.location.href = path;
}
