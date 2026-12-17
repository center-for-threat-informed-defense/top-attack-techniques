import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import { importPrevalenceWorkbook } from "./importPrevalenceWorkbook.ts";

describe("importPrevalenceWorkbook", () => {
  it("converts the first worksheet into prevalence JSON", async () => {
    const [workbook, expectedJson] = await Promise.all([
      readFile(new URL("../../public/sample_prevalence.xlsx", import.meta.url)),
      readFile(new URL("../../public/sample_prevalence.json", import.meta.url), "utf8"),
    ]);

    const workbookData = new Uint8Array(workbook).buffer;
    assert.deepEqual(await importPrevalenceWorkbook(workbookData), JSON.parse(expectedJson));
  });
});
