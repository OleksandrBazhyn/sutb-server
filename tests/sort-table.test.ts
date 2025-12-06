import { Table } from "../src/core/table";
import { Field } from "../src/core/field";
import { FieldType } from "../src/core/fieldType";

function getValue(record: any, field: string) {
  return record.cells.get(field)?.value;
}

test("Table sorting by integer field ASC and DESC", () => {
  const table = new Table("scores", [
    new Field("id", FieldType.Integer, true),
    new Field("score", FieldType.Integer, true),
  ]);

  table.addRecord({ id: 1, score: 50 });
  table.addRecord({ id: 2, score: 10 });
  table.addRecord({ id: 3, score: 80 });

  table.sortByField("score", true);
  expect(table.records.map(r => getValue(r, "score"))).toEqual([10, 50, 80]);

  table.sortByField("score", false);
  expect(table.records.map(r => getValue(r, "score"))).toEqual([80, 50, 10]);
});
