import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const base = process.env.TEST_API;
if (!base)
  throw new Error(
    "TEST_API must point to a disposable test API/database; see README.",
  );
async function send(method, path, body) {
  const r = await fetch(base + "/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { status: r.status, body: await r.json() };
}
async function request(method, path, body, status = 200) {
  const r = await send(method, path, body);
  assert.equal(r.status, status, JSON.stringify(r.body));
  return r.body.data;
}
const get = (p) => request("GET", p);
const post = (p, b, status) => request("POST", p, b, status);
const employee = () =>
  post("employees", {
    name: "API test " + randomUUID(),
    title: "Test",
    color: "#4263eb",
  });
const meeting = (employeeId, startAt, endAt) => ({
  employeeId,
  title: "Test meeting",
  clientName: "Test Client",
  clientEmail: "client@example.com",
  note: "Test",
  startAt,
  endAt,
});
const statuses = (replies) => replies.map((r) => r.status).sort();

test("database health", async () =>
  assert.equal((await get("health")).status, "ok"));

test("unknown appointment is a 404", async () => {
  const e = await employee();
  const input = meeting(e.id, "2027-02-01T09:00:00Z", "2027-02-01T10:00:00Z");
  await request(
    "PUT",
    "appointments/" + randomUUID(),
    { ...input, version: 1 },
    404,
  );
});

test("overlap races, adjacent appointments, stale versions and terminal status", async () => {
  const e = await employee();
  const input = meeting(e.id, "2027-02-01T09:00:00Z", "2027-02-01T10:00:00Z");
  const responses = await Promise.all(
    [1, 2].map(() => send("POST", "appointments", input)),
  );
  assert.deepEqual(statuses(responses), [200, 409]);
  const a = responses.find((r) => r.status === 200).body.data;
  const adjacent = await post("appointments", {
    ...input,
    startAt: input.endAt,
    endAt: "2027-02-01T11:00:00Z",
  });
  assert.ok(adjacent.id);
  const updated = await request("PUT", "appointments/" + a.id, {
    ...input,
    title: "Updated",
    version: 1,
  });
  assert.equal(updated.version, 2);
  await request("PUT", "appointments/" + a.id, { ...input, version: 1 }, 409);
  const cancelled = await request("PATCH", "appointments/" + a.id + "/status", {
    status: "CANCELLED",
    version: 2,
  });
  assert.equal(cancelled.version, 3);
  await post("appointments", input);
  await request(
    "PATCH",
    "appointments/" + a.id + "/status",
    { status: "COMPLETED", version: 3 },
    409,
  );
  await request("PUT", "appointments/" + a.id, { ...input, version: 3 }, 409);
  await post("appointments", { ...input, endAt: input.startAt }, 400);
  const rows = await get(
    "appointments?from=2027-02-01T00:00:00Z&to=2027-02-02T00:00:00Z",
  );
  assert.equal(rows.filter((x) => x.employeeId === e.id).length, 3);
});

test("one of ten simultaneous overlapping bookings is accepted", async () => {
  const e = await employee();
  const starts = ["09:00", "09:15", "09:30", "09:45", "10:00"];
  const replies = await Promise.all(
    [...starts, ...starts].map((start) =>
      send(
        "POST",
        "appointments",
        meeting(e.id, `2027-02-02T${start}:00Z`, "2027-02-02T12:00:00Z"),
      ),
    ),
  );
  assert.deepEqual(statuses(replies), [200, ...Array(9).fill(409)]);
});

test("one of two edits made from the same version is accepted", async () => {
  const e = await employee();
  const input = meeting(e.id, "2027-02-03T09:00:00Z", "2027-02-03T10:00:00Z");
  const a = await post("appointments", input);
  const replies = await Promise.all(
    ["First", "Second"].map((title) =>
      send("PUT", "appointments/" + a.id, { ...input, title, version: 1 }),
    ),
  );
  assert.deepEqual(statuses(replies), [200, 409]);
  assert.equal(
    replies.find((r) => r.status === 409).body.error,
    "Kayıt değişmiş; yeniden yükleyin.",
  );
  const [saved] = (
    await get("appointments?from=2027-02-03T00:00:00Z&to=2027-02-04T00:00:00Z")
  ).filter((x) => x.id === a.id);
  assert.equal(saved.version, 2);
  assert.equal(
    saved.title,
    replies.find((r) => r.status === 200).body.data.title,
  );
});

test("opposite reassignments both conflict instead of deadlocking", async () => {
  const [first, second] = [await employee(), await employee()];
  const slot = ["2027-02-04T09:00:00Z", "2027-02-04T10:00:00Z"];
  const a = await post("appointments", meeting(first.id, ...slot));
  const b = await post("appointments", meeting(second.id, ...slot));
  const replies = await Promise.all([
    send("PUT", "appointments/" + a.id, {
      ...meeting(second.id, ...slot),
      version: 1,
    }),
    send("PUT", "appointments/" + b.id, {
      ...meeting(first.id, ...slot),
      version: 1,
    }),
  ]);
  assert.deepEqual(statuses(replies), [409, 409]);
});

test("a time zone offset is required and applied", async () => {
  const e = await employee();
  const created = await post(
    "appointments",
    meeting(e.id, "2027-02-05T10:00:00+03:00", "2027-02-05T11:00:00+03:00"),
  );
  assert.equal(
    new Date(created.startAt).toISOString(),
    "2027-02-05T07:00:00.000Z",
  );
  const rows = await get(
    "appointments?from=2027-02-05T07:00:00Z&to=2027-02-05T08:00:00Z",
  );
  assert.ok(rows.some((x) => x.id === created.id));
  const r = await send(
    "POST",
    "appointments",
    meeting(e.id, "2027-02-05T12:00:00", "2027-02-05T13:00:00"),
  );
  assert.equal(r.status, 400);
  assert.equal(r.body.error, "Saat dilimi içeren tarih gerekli.");
});

test("list range is required and limited to 31 days", async () => {
  assert.equal((await send("GET", "appointments")).status, 400);
  const tooLong = await send(
    "GET",
    "appointments?from=2027-01-01T00:00:00Z&to=2027-04-01T00:00:00Z",
  );
  assert.equal(tooLong.status, 400);
});
