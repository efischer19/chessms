import { test } from "node:test";
import assert from "node:assert/strict";
import { LINK_VERSION } from "../src/core/version.js";

test("link version is a single base64url character", () => {
  assert.match(LINK_VERSION, /^[A-Za-z0-9_-]$/);
});
