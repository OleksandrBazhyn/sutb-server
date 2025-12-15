import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";

import { Database } from "./core/database";
import { Field } from "./core/field";
import { FieldType, fieldTypeFromString } from "./core/fieldType";
import { RecordData } from "./core/types";
import { SimpleFilterExpression } from "./core/filters/SimpleFilterExpression";
import { Cell } from "./core/cell";
import { Record } from "./core/record";
import { Logger } from "./core/logger";

const app = express();
app.use(cors());
app.use(express.json());

let db = new Database("RemoteDB");

function convertValueForField(raw: unknown, field: Field): unknown {
  if (raw === "" || raw === undefined || raw === null) return null;

  switch (field.type) {
    case FieldType.Integer:
      return Number(raw);

    case FieldType.Real:
      return Number(raw);

    case FieldType.Email:
    case FieldType.Char:
    case FieldType.String:
      return String(raw);

    case FieldType.Enum:
      return String(raw);

    default:
      return raw;
  }
}

app.get("/tables", (req, res) => {
  res.json(db.listTables());
});

app.get("/tables/:name/schema", (req, res) => {
  try {
    const table = db.getTable(req.params.name);

    res.json(
      table.fields.map(f => ({
        name: f.name,
        type: f.type,
        isRequired: f.isRequired,
        maxLength: f.maxLength,
        enumValues: f.enumValues,
      }))
    );
  } catch (err) {
    Logger.error(String(err));
    res.status(404).json({ error: String(err) });
  }
});

app.post("/tables", (req, res) => {
  try {
    const { name, fields } = req.body as {
      name: string;
      fields: {
        name: string;
        type: string;
        isRequired: boolean;
        maxLength?: number;
        enumValues?: string[];
      }[];
    };

    Logger.info(`Створення таблиці "${name}"`);

    if (!name?.trim()) {
      return res.status(400).json({ success: false, error: "Назва таблиці обов’язкова." });
    }

    if (db.listTables().includes(name)) {
      return res.status(400).json({ success: false, error: "Таблиця вже існує." });
    }

    if (!fields?.length) {
      return res.status(400).json({ success: false, error: "Має бути хоча б одне поле." });
    }

    const duplicates = fields
      .map(f => f.name)
      .filter((n, i, arr) => arr.indexOf(n) !== i);
    if (duplicates.length) {
      return res.status(400).json({
        success: false,
        error: `Повторювані поля: ${duplicates.join(", ")}`,
      });
    }

    const realFields = fields.map(
      f =>
        new Field(
          f.name,
          fieldTypeFromString(f.type),
          f.isRequired,
          f.maxLength,
          f.enumValues
        )
    );

    db.createTable(name, realFields);

    res.json({ success: true });
  } catch (err) {
    Logger.error(String(err));
    res.status(500).json({ success: false, error: String(err) });
  }
});

app.get("/tables/:name/records", (req, res) => {
  try {
    const table = db.getTable(req.params.name);

    res.json(
      table.records.map(r => ({
        id: r.id,
        data: Object.fromEntries([...r.cells.entries()].map(([k, c]) => [k, c.value])),
      }))
    );
  } catch (err) {
    Logger.error(String(err));
    res.status(404).json({ error: String(err) });
  }
});

app.post("/tables/:name/records", (req, res) => {
  try {
    const table = db.getTable(req.params.name);
    const payload = req.body as RecordData;

    const converted: RecordData = {};
    for (const field of table.fields) {
      if (Object.prototype.hasOwnProperty.call(payload, field.name)) {
        converted[field.name] = convertValueForField(
          (payload as any)[field.name],
          field
        );
      }
    }

    const rec = table.addRecord(converted);
    res.json({ success: true, id: rec.id });
  } catch (err) {
    Logger.error(`Помилка додавання запису: ${String(err)}`);
    res.status(400).json({ success: false, error: String(err) });
  }
});

app.post("/tables/:name/sort", (req, res) => {
  try {
    const { fieldName, asc } = req.body as { fieldName: string; asc: boolean };

    const table = db.getTable(req.params.name);
    table.sortByField(fieldName, asc);

    res.json({ success: true });
  } catch (err) {
    Logger.error(`Помилка сортування: ${String(err)}`);
    res.status(400).json({ success: false, error: String(err) });
  }
});

app.post("/tables/:name/filter", (req, res) => {
  try {
    const { fieldName, operator, value } = req.body;

    const table = db.getTable(req.params.name);
    const field = table.fields.find(f => f.name === fieldName);

    if (!field) {
      throw new Error(`Поле "${fieldName}" не знайдено`);
    }

    const convertedValue = convertValueForField(value, field);
    const expr = new SimpleFilterExpression(fieldName, operator, convertedValue);

    const filtered = table.filterByExpression(expr);

    res.json(
      filtered.map(r => ({
        id: r.id,
        data: Object.fromEntries([...r.cells.entries()].map(([k, c]) => [k, c.value])),
      }))
    );
  } catch (err) {
    Logger.error(`Помилка фільтрації: ${String(err)}`);
    res.status(400).json({ success: false, error: String(err) });
  }
});

app.post("/database/save", (req, res) => {
  try {
    const filePath = path.join(process.cwd(), "remote-db.json");
    const json = JSON.stringify(db.serialize(), null, 2);
    fs.writeFileSync(filePath, json, "utf8");

    Logger.info(`БД збережено → ${filePath}`);
    res.json({ success: true, file: filePath });
  } catch (err) {
    Logger.error(`Помилка збереження: ${String(err)}`);
    res.status(500).json({ success: false, error: String(err) });
  }
});

app.get("/database/export", (req, res) => {
  res.setHeader("Content-Disposition", "attachment; filename=database.json");
  res.json(db.serialize());
});

app.post("/database/load-file", (req, res) => {
  try {
    const json = req.body;

    if (!json || typeof json !== "object") {
      return res.status(400).json({ error: "Некоректний JSON" });
    }

    const restored = new Database(json.name ?? "ImportedDB");

    for (const t of json.tables) {
      const fields = t.fields.map(
        (f: any) =>
          new Field(
            f.name,
            fieldTypeFromString(f.type),
            f.isRequired,
            f.maxLength,
            f.enumValues
          )
      );

      const table = restored.createTable(t.name, fields);

      for (const rec of t.records) {
        const cells = new Map<string, Cell>();

        for (const [fname, value] of Object.entries(rec.data)) {
          const field = table.fields.find(f => f.name === fname);
          if (!field) throw new Error(`Field ${fname} not found`);

          cells.set(fname, new Cell(field, value));
        }

        table.records.push(new Record(rec.id, cells));
      }

      table.nextId = t.nextId ?? table.records.length + 1;
    }

    db = restored;
    Logger.info("БД імпортовано з JSON-файлу");

    res.json({ success: true, tables: db.listTables() });
  } catch (err) {
    Logger.error(`Помилка import load-file: ${String(err)}`);
    res.status(500).json({ success: false, error: String(err) });
  }
});

app.post("/database/load", (req, res) => {
  try {
    const filePath = path.join(process.cwd(), "remote-db.json");

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        error: "remote-db.json не знайдено",
      });
    }

    const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
    const restored = new Database(raw.name);

    for (const t of raw.tables) {
      const fields = t.fields.map(
        (f: any) =>
          new Field(
            f.name,
            fieldTypeFromString(f.type),
            f.isRequired,
            f.maxLength,
            f.enumValues
          )
      );

      const table = restored.createTable(t.name, fields);

      for (const rec of t.records) {
        const cells = new Map<string, Cell>();

        for (const [fname, value] of Object.entries(rec.data)) {
          const field = table.fields.find(f => f.name === fname);
          if (!field) throw new Error(`Field ${fname} not found`);

          cells.set(fname, new Cell(field, value));
        }

        table.records.push(new Record(rec.id, cells));
      }

      table.nextId = t.nextId ?? (table.records.length + 1);
    }

    db = restored;
    Logger.info("БД відновлено з remote-db.json");

    res.json({ success: true, tables: db.listTables() });
  } catch (err) {
    Logger.error(`Помилка load: ${String(err)}`);
    res.status(500).json({ success: false, error: String(err) });
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  Logger.info(`Remote server running http://localhost:${PORT}`);
  console.log(`Remote server running http://localhost:${PORT}`);
});
