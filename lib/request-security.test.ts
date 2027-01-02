import assert from "node:assert/strict";
import test from "node:test";
import { isSameOriginRequest } from "./request-security";

test("accepts only requests whose Origin host matches the request host", () => {
  assert.equal(isSameOriginRequest(new Headers({
    origin: "https://shop.example",
    host: "shop.example",
  })), true);
  assert.equal(isSameOriginRequest(new Headers({
    origin: "https://attacker.example",
    host: "shop.example",
  })), false);
  assert.equal(isSameOriginRequest(new Headers({ host: "shop.example" })), false);
});
