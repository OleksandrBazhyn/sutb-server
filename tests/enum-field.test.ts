import { Table } from "../src/core/table";
import { Field } from "../src/core/field";
import { FieldType } from "../src/core/fieldType";

test("Enum field accepts only allowed values", () => {
  const table = new Table("tickets", [
    new Field("status", FieldType.Enum, true, undefined, ["new", "active", "closed"]),
  ]);

  table.addRecord({ status: "new" });
  table.addRecord({ status: "active" });

  expect(table.records.length).toBe(2);

  expect(() => table.addRecord({ status: "pending" })).toThrow();
});
