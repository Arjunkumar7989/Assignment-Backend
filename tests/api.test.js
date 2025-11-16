const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../server"); // path from __tests__ folder

describe("Basic API tests", () => {
  it("GET / should return Hello message", async () => {
    const res = await request(app).get("/");
    expect(res.statusCode).toEqual(200);
    expect(res.text).toBe("Hello, Analytics Engine!");
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });
});
