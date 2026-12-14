
import { describe, it, expect } from "vitest";
import http from "node:http";
import { createApp } from "../src/compositionRoot.js";
import { loadConfig } from "../src/config/loadConfig.js";

describe("GraphQL Server", () => {
  it("should return location successfully", async () => {
    const config = loadConfig({
      PORT: "0",
    });

    const { yoga } = createApp({ config });

    const server = http.createServer(yoga);

    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", resolve);
    });

    try {
      const address = server.address();

      if (!address || typeof address === "string") {
        throw new Error("Server failed to start");
      }

      const response = await fetch(
        `http://127.0.0.1:${address.port}/graphql`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            query: `
              query {
                getLocation {
                  id
                  name
                  latitude
                  longitude
                }
              }
            `,
          }),
        }
      );

      const result = await response.json();

      expect(response.status).toBe(200);

      expect(result).toEqual({
        data: {
          getLocation: {
            id: "1",
            name: "New York",
            latitude: 40.7128,
            longitude: -74.006,
          },
        },
      });
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    }
  });
});
