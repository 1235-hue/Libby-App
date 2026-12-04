// Values the app root binds through the service's input, stashed by the
// entry (main.ts) before the Nest modules initialize.
let values: { frontendOrigin: string; jwtAccessSecret: string } | undefined;

export function setAppInput(input: { frontendOrigin: string; jwtAccessSecret: string }): void {
  values = input;
}

export function appInput(): { frontendOrigin: string; jwtAccessSecret: string } {
  if (!values) {
    throw new Error('The app input was not set; main.ts must run service.input() first.');
  }
  return values;
}
