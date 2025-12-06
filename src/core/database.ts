import { Table } from "./table";
import { Field } from "./field";
import { Logger } from "./logger";
import { RecordData } from "./types";

export class Database {
  public tables: Map<string, Table> = new Map();

  constructor(public name: string) {}

  createTable(name: string, fields: Field[]): Table {
    if (this.tables.has(name)) {
      throw new Error(`Таблиця з назвою "${name}" вже існує.`);
    }

    const table = new Table(name, fields);
    this.tables.set(name, table);
    Logger.info(`Створено таблицю "${name}" з ${fields.length} полями.`);
    return table;
  }

  getTable(name: string): Table {
    const table = this.tables.get(name);
    if (!table) {
      throw new Error(`Таблицю "${name}" не знайдено.`);
    }
    return table;
  }

  listTables(): string[] {
    return [...this.tables.keys()];
  }

  // Використовується сервером для збереження в remote-db.json
  serialize(): {
    name: string;
    tables: {
      name: string;
      nextId: number;
      fields: {
        name: string;
        type: string;
        isRequired: boolean;
        maxLength?: number;
        enumValues?: string[];
      }[];
      records: {
        id: number;
        data: RecordData;
      }[];
    }[];
  } {
    return {
      name: this.name,
      tables: [...this.tables.entries()].map(([name, table]) => ({
        name,
        nextId: table.nextId,
        fields: table.fields.map(f => ({
          name: f.name,
          type: f.type,
          isRequired: f.isRequired,
          maxLength: f.maxLength,
          enumValues: f.enumValues,
        })),
        records: table.records.map(r => ({
          id: r.id,
          data: Object.fromEntries(
            [...r.cells.entries()].map(([k, cell]) => [k, cell.value]),
          ) as RecordData,
        })),
      })),
    };
  }
}
