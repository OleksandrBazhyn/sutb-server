import fs from "fs";
import { Database } from "../database";
import { Field } from "../field";
import { fieldTypeFromString } from "../fieldType";
import { Cell } from "../cell";
import { Record as SutbRecord } from "../record";

export class DatabaseStorage {
  /** Зберігаємо БД у файлі в тому ж форматі, що й Database.serialize() */
  static saveToFile(db: Database, filePath: string) {
    const data = db.serialize();
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  }

  /** Завантажуємо БД з файлу у форматі serialize() */
  static loadFromFile(filePath: string): Database {
    if (!fs.existsSync(filePath)) {
      throw new Error("Файл БД не існує: " + filePath);
    }

    const raw = fs.readFileSync(filePath, "utf-8");
    const json = JSON.parse(raw);

    if (!json.tables || !Array.isArray(json.tables)) {
      throw new Error("Некоректний формат БД (немає tables)");
    }

    const db = new Database(json.name ?? "ImportedDB");

    for (const t of json.tables) {
      const fields = (t.fields || []).map(
        (f: any) =>
          new Field(
            f.name,
            fieldTypeFromString(f.type),
            f.isRequired,
            f.maxLength,
            f.enumValues
          )
      );

      const table = db.createTable(t.name, fields);
      table.nextId = typeof t.nextId === "number" ? t.nextId : 1;

      for (const rec of t.records || []) {
        const cells = new Map<string, Cell>();

        if (rec.data && typeof rec.data === "object") {
          for (const [fname, value] of Object.entries(rec.data)) {
            const field = table.fields.find(f => f.name === fname);
            if (!field) continue;
            cells.set(fname, new Cell(field, value));
          }
        }

        table.records.push(new SutbRecord(rec.id, cells));
        if (typeof rec.id === "number" && rec.id >= table.nextId) {
          table.nextId = rec.id + 1;
        }
      }
    }

    return db;
  }
}
