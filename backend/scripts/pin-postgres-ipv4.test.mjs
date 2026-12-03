import assert from "node:assert/strict";
import test from "node:test";
import { parse } from "pg-connection-string";

import { connectionStringForNodePg } from "./pin-postgres-ipv4.mjs";

const ipv4Url =
  "postgresql://user:secret@32.184.219.193/neondb?sslmode=require&options=endpoint%3Dep-test";

test("IPv4 Neon URLs use libpq sslmode=require so node-pg does not verify the IP", () => {
  const adapted = connectionStringForNodePg(ipv4Url);
  const parsed = parse(adapted);
  assert.equal(parsed.uselibpqcompat, "true");
  assert.equal(parsed.ssl.rejectUnauthorized, false);
  assert.equal(parsed.host, "32.184.219.193");
  assert.equal(parsed.options, "endpoint=ep-test");
});

test("hostname URLs stay unchanged so TLS can verify the Neon certificate", () => {
  const hostnameUrl = "postgresql://user:secret@ep-test.neon.tech/neondb?sslmode=require";
  assert.equal(connectionStringForNodePg(hostnameUrl), hostnameUrl);
});
