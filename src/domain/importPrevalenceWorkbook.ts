import { readSheet, SheetNotFoundError } from "read-excel-file/browser";

export interface UploadedPrevalence {
  Technique: string;
  Prevalence: number;
}

/**
 * Converts the first worksheet of an uploaded .xlsx file into prevalence data.
 * The worksheet must contain `Technique` and `Prevalence` column headers.
 */
export async function importPrevalenceWorkbook(
  workbookData: ArrayBuffer,
): Promise<UploadedPrevalence[]> {
  const rows = await readSheet(workbookData, 1).catch((error: unknown) => {
    if (error instanceof SheetNotFoundError) {
      throw new Error("The workbook does not contain a worksheet.");
    }
    throw error;
  });

  const headerRow = rows[0] ?? [];
  const headers = new Map<string, number>();
  headerRow.forEach((cell, column) => {
    headers.set(String(cell ?? "").trim(), column);
  });

  const techniqueColumn = headers.get("Technique");
  const prevalenceColumn = headers.get("Prevalence");
  if (techniqueColumn === undefined || prevalenceColumn === undefined) {
    throw new Error(
      "The first worksheet must include Technique and Prevalence columns.",
    );
  }

  const importedPrevalence: UploadedPrevalence[] = [];
  for (let rowIndex = 1; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex];
    const technique = String(row[techniqueColumn] ?? "").trim();
    const prevalenceText = String(row[prevalenceColumn] ?? "").trim();

    if (!technique && !prevalenceText) {
      continue;
    }

    const prevalence = Number(prevalenceText);
    if (!technique || !Number.isFinite(prevalence)) {
      throw new Error(`Invalid prevalence data in row ${rowIndex + 1}.`);
    }

    importedPrevalence.push({
      Technique: technique,
      Prevalence: prevalence,
    });
  }

  return importedPrevalence;
}
