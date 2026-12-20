import { describe, expect, it } from "vitest";
import { toCountries } from "./geo-data";

describe("toCountries", () => {
  it("maps ISO codes to polygons", () => {
    const c = toCountries({ countries: [{ iso: "THA", nameTh: "ไทย", label: [101, 15], polygons: [[[0, 0], [1, 0], [1, 1], [0, 0]]] }] });
    expect(Object.keys(c)).toEqual(["THA"]);
    expect(c.THA).toHaveLength(1);
  });
});
