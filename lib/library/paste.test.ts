import { describe, expect, it } from "vitest";
import { insertPasted } from "@/lib/activitySets/insertPasted";
import { answerColumn, fillAnswers, readPaste, rowsFromSheet } from "./paste";

describe("readPaste", () => {
  it("splits tabs and pipes", () => {
    expect(readPaste("cat\tแมว\r\ndog|หมา|แมว\n\n")).toEqual({
      unsure: false,
      items: [{ a: "cat", b: "แมว" }, { a: "dog", b: "หมา", wrong: "แมว" }],
    });
  });
  it("keeps a plain line as a question", () => {
    expect(readPaste("ทำไมฟ้าสีฟ้า")).toEqual({ unsure: false, items: [{ a: "ทำไมฟ้าสีฟ้า", b: "" }] });
  });
  it("does not split = or - until told to", () => {
    expect(readPaste("5 - 3 = ?")).toEqual({ unsure: true, items: [{ a: "5 - 3 = ?", b: "" }] });
    expect(readPaste("apple = แอปเปิล\ncat - แมว", true)).toEqual({
      unsure: false,
      items: [{ a: "apple", b: "แอปเปิล" }, { a: "cat", b: "แมว" }],
    });
    expect(readPaste("apple = แอปเปิล", false)).toEqual({ unsure: false, items: [{ a: "apple = แอปเปิล", b: "" }] });
  });
  it("is sure about a spreadsheet block even when a cell holds a sum", () => {
    expect(readPaste("5 - 3 = ?\t2")).toEqual({ unsure: false, items: [{ a: "5 - 3 = ?", b: "2" }] });
  });
  it("keeps all of the answer when splitting at a dash", () => {
    expect(readPaste("cat - แมว - สัตว์", true).items).toEqual([{ a: "cat", b: "แมว - สัตว์" }]);
  });
  it("drops lines with an answer but no question", () => {
    expect(readPaste("\tแมว").items).toEqual([]);
  });
});

it("reads Excel rows, numbers included", () => {
  expect(rowsFromSheet([["2+2", 4], ["ทำไม"], [], [null, "x"], ["6×7", 42, 48]])).toEqual([
    { a: "2+2", b: "4" },
    { a: "ทำไม", b: "" },
    { a: "6×7", b: "42", wrong: "48" },
  ]);
});

it("cuts pasted text at the library's own limits", () => {
  const pasted = [{ id: "1", a: "ก".repeat(400), b: "ข".repeat(400) }];
  const { rows } = insertPasted([], -1, pasted, { a: 300, b: 120 });
  expect([rows[0].a.length, rows[0].b.length]).toEqual([300, 120]);
});

describe("a column pasted into the answers", () => {
  const rows = [
    { id: "1", a: "apple", b: "" },
    { id: "2", a: "banana", b: "old", wrong: "x" },
    { id: "3", a: "", b: "" },
  ];
  const newId = () => "new";

  it("is recognised only when no line holds two cells", () => {
    expect(answerColumn("แอปเปิล\r\nกล้วย\r\n")).toEqual(["แอปเปิล", "กล้วย"]);
    expect(answerColumn("5 - 3\n\nส้ม")).toEqual(["5 - 3", "", "ส้ม"]);
    expect(answerColumn("apple\tแอปเปิล\nbanana\tกล้วย")).toBeNull();
    expect(answerColumn("apple | แอปเปิล")).toBeNull();
  });

  it("fills downward beside the questions, and a blank cell changes nothing", () => {
    expect(fillAnswers(rows, 0, ["แอปเปิล", "กล้วย"], newId).rows).toEqual([
      { id: "1", a: "apple", b: "แอปเปิล" },
      { id: "2", a: "banana", b: "กล้วย", wrong: "x" },
      rows[2],
    ]);
    expect(fillAnswers(rows, 0, ["", "กล้วย"], newId)).toMatchObject({ filled: 1, dropped: 0, rows: [{ b: "" }, { b: "กล้วย" }, {}] });
  });

  it("keeps answers past the last question as new rows, up to the limit", () => {
    expect(fillAnswers(rows, 2, ["c", "d"], newId).rows.slice(2)).toEqual([{ id: "3", a: "", b: "c" }, { id: "new", a: "", b: "d" }]);
    const full = Array.from({ length: 200 }, (_, i) => ({ id: `${i}`, a: `q${i}`, b: "" }));
    expect(fillAnswers(full, 199, ["x", "y"], newId)).toMatchObject({ filled: 1, dropped: 1 });
  });
});
