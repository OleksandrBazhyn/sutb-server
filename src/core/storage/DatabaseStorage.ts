import fs from "fs";
import { Database } from "../database";
import { Field } from "../field";
import { FieldType } from "../fieldType";
import { Record } from "../record";
import { Cell } from "../cell";

export class DatabaseStorage {
    static save(database: Database, filePath: string): void {
        const data = {
            name: database.name,
            tables: [...database.tables.entries()].map(([name, table]) => ({
                name,
                nextId: table.nextId,
                fields: table.fields.map(f => ({
                    name: f.name,
                    type: f.type,
                    isRequired: f.isRequired,
                    maxLength: f.maxLength,
                    enumValues: f.enumValues
                })),
                records: table.records.map(r => ({
                    id: r.id,
                    cells: [...r.cells.entries()].map(([fieldName, cell]) => ({
                        field: fieldName,
                        value: cell.value
                    }))
                }))
            }))
        };

        fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
    }

    static load(filePath: string): Database {
        const raw = fs.readFileSync(filePath, "utf8");
        const data = JSON.parse(raw);

        const db = new Database(data.name);

        for (const tableData of data.tables as any[]) {

            const fields = tableData.fields.map((f: any) =>
                new Field(
                    f.name,
                    f.type as FieldType,
                    f.isRequired,
                    f.maxLength,
                    f.enumValues
                )
            );

            const table = db.createTable(tableData.name, fields);

            table.nextId = tableData.nextRecordId ?? 1;

            for (const rec of tableData.records) {
                const cellsMap = new Map<string, Cell>();

                for (const c of rec.cells) {
                    const field = table.fields.find(f => f.name === c.field);
                    if (!field) {
                        throw new Error(`Field ${c.field} not found in table ${table.name}`);
                    }
                    cellsMap.set(c.field, new Cell(field, c.value));
                }

                const record = new Record(rec.id, cellsMap);
                table.records.push(record);
            }
        }

        return db;
    }
}
