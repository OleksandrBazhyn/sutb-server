import { Table } from "../src/core/table";
import { Field } from "../src/core/field";
import { FieldType } from "../src/core/fieldType";

function getValue(record: any, field: string) {
  return record.cells.get(field)?.value;
}

test("Sorting string field alphabetically", () => {
  const table = new Table("names", [
    new Field("name", FieldType.String, true),
  ]);

  table.addRecord({ name: "Oleg" });
  table.addRecord({ name: "Alex" });
  table.addRecord({ name: "Yana" });

  table.sortByField("name", true);
  expect(table.records.map(r => getValue(r, "name"))).toEqual([
    "Alex", "Oleg", "Yana"
  ]);

  table.sortByField("name", false);
  expect(table.records.map(r => getValue(r, "name"))).toEqual([
    "Yana", "Oleg", "Alex"
  ]);
});
