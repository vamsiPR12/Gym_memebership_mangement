/** First-admin setup needs the server's SETUP_TOKEN; with none configured (or a short one) setup stays closed. */
export const setupTokenOk = (expected: string | undefined, given: string) =>
  typeof expected === "string" && expected.length >= 16 && given === expected;
