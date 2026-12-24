const { readSheet } = require("read-excel-file/node");
const fs = require("node:fs/promises");
const { updateControlMetadata } = require("./update_control_metadata");
const SOURCE_FILE = "src/data/Calculator.xlsx";
const DESTINATION_FILE = "src/data/Techniques.json";

(async function () {
  // initialize new list for techniques
  const techniques = [];
  const subtechniques = [];
  // read from techniques tab first to get the technique metadata (ID, name, etc.)
  console.log("Reading from Calculator spreadsheet...");
  const techniqueList = await readSheet(SOURCE_FILE, "techniques", { trim: false });
  for (const row of techniqueList.slice(1)) {
    if (row[0]) {
      const t = {
        tid: row[0],
        name: row[1],
        description: row[2]?.replace(/\r\n/g, "\n") ?? null,
        url: row[3],
        detection: row[8]?.replace(/\r\n/g, "\n") ?? null,
        platforms: row[9].toString().split(", "),
        data_sources: row[10]
          ? row[10].toString().split(", ")
          : [],
        is_subtechnique: Boolean(row[11]),
        supertechnique: row[12]?.trim() ? row[12] : null,
        subtechniques: [],
        mitigations: [],
      };
      if (t.is_subtechnique) {
        subtechniques.push(t);
      }
      techniques.push(t);
    }
  }

  console.log("Parsed technique metadata from Techniques tab ");

  // read from mitigations tab to get a list of all mitigations
  const mitigations = [];
  const mitigationSheet = await readSheet(SOURCE_FILE, "mitigations", { trim: false });
  console.log("Parsing mitigation objects... ");
  for (const row of mitigationSheet.slice(1)) {
    if (row[0]) {
      const m = {
        mid: row[0],
        name: row[2],
        description: row[3],
        // The workbook stores the destination URL as the cell text.
        url: row[4] ?? undefined,
      };
      mitigations.push(m);
    }
  }
  console.log("Parsing relationships... ");
  // read from relationships tab to assign mitigations to techniques
  const relationshipSheet = await readSheet(SOURCE_FILE, "relationships", { trim: false });
  for (const row of relationshipSheet.slice(1)) {
    if (row[0]?.startsWith("M")) {
      const mitigation = mitigations.find((m) => m.mid === row[0]);
      if (row[5].includes(".")) {
        const subtechnique = subtechniques.find(
          (t) => t.tid === row[5]
        );
        if (subtechnique) {
          subtechnique.mitigations.push(mitigation);
        }
      } else {
        const technique = techniques.find((t) => t.tid === row[5]);
        if (technique) {
          technique.mitigations.push(mitigation);
        }
      }
    }
  }
  console.log("Parsed relationships");
  // add subtechniques to techniques
  console.log("Parsing subtechniques...");
  for (const subtechnique of subtechniques) {
    const technique = techniques.find(
      (t) => t.tid === subtechnique.supertechnique
    );
    const s = {
      tid: subtechnique.tid,
      name: subtechnique.name,
      url: subtechnique.url,
      description: subtechnique.description,
      detection: subtechnique.detection,
      mitigations: subtechnique.mitigations,
    };
    technique.subtechniques.push(s);
  }
  console.log("Parsed subtechniques");
  // read from the methodology tab to add scores to the technique objects
  const scoreList = await readSheet(SOURCE_FILE, "Methodology", { trim: false });
  for (const row of scoreList.slice(3)) {
    const id = row[2];
    if (id) {
      const technique = techniques.find((t) => t.tid == id);
      if (technique && technique.tid) {
        // Preserve the previous JSON representation of empty or zero formula scores.
        technique.cumulative_score = row[1] || undefined;
        technique.adjusted_score = technique.cumulative_score;
        technique.has_sigma = !!row[17];
        technique.has_es_siem = !!row[22];
        technique.has_splunk = !!row[20];

        technique.cis_controls = row[25]
          ? row[25].toString().split(/\s*,\s*/)
          : [];
        // Match the unpadded labels used by the NIST metadata.
        technique.nist_controls = row[30]
          ? row[30].toString().split(/\s*,\s*/).map((code) => code.trim().replace(/-0+(?=\d)/, "-"))
          : [];

        technique.process_coverage = !!parseInt(row[45]);
        technique.network_coverage = !!parseInt(row[47]);
        technique.file_coverage = !!parseInt(row[49]);
        technique.cloud_coverage = !!parseInt(row[51]);
        technique.hardware_coverage = !!parseInt(row[53]);

        technique.actionability_score = {
          combined_score: row[36] || undefined,
          mitigation_score: row[39],
          detection_score: row[42],
        };
        technique.choke_point_score = row[11] ?? undefined;
        technique.prevalence_score = row[16];
      }
    }
  }
  console.log("Parsed scores from Methodology page");
  // export technique list to JSON
  const str = JSON.stringify(techniques, null, 4);
  await fs.writeFile(DESTINATION_FILE, str);
  console.log("Export technique data to Techniques.json");

  const nistControlCodes = new Set(
    techniques.flatMap((technique) => technique.nist_controls ?? [])
  );
  const cisControlCodes = new Set(
    techniques.flatMap((technique) => technique.cis_controls ?? [])
  );
  await updateControlMetadata(nistControlCodes, cisControlCodes);
})().catch((error) => {
  console.error(`Unable to update techniques: ${error.message}`);
  process.exitCode = 1;
});
