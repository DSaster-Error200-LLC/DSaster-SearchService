import { getPublicBasePath } from "./public-base-path.js";

describe("getPublicBasePath", () => {
  it("returns PUBLIC_BASE_PATH when it is set", () => {
    expect(getPublicBasePath({ PUBLIC_BASE_PATH: "/search" })).toBe("/search");
  });

  it("removes trailing slashes", () => {
    expect(getPublicBasePath({ PUBLIC_BASE_PATH: "/search/" })).toBe("/search");
  });

  it("adds the leading slash", () => {
    expect(getPublicBasePath({ PUBLIC_BASE_PATH: "search" })).toBe("/search");
  });

  it.each([undefined, "", " ", "/"])(
    "returns undefined for %j",
    (PUBLIC_BASE_PATH) => {
      expect(getPublicBasePath({ PUBLIC_BASE_PATH })).toBeUndefined();
    },
  );
});
