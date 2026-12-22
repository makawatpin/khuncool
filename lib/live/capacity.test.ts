import { expect, it } from "vitest";
import { seatStatus } from "./capacity";

it("is free with nothing open", () => expect(seatStatus(0, 35)).toEqual({ level: "free", left: 179 }));
it("is free when exactly 40 seats stay after booking", () => expect(seatStatus(104, 35).level).toBe("free"));
it("is tight below 40 after booking", () => expect(seatStatus(109, 35)).toEqual({ level: "tight", left: 70 }));
it("is full when the request does not fit", () => expect(seatStatus(150, 35)).toEqual({ level: "full", left: 29 }));
it("never reports a negative number", () => expect(seatStatus(200, 1)).toEqual({ level: "full", left: 0 }));
