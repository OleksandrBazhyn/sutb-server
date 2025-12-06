import { Table } from "../src/core/table";
import { Field } from "../src/core/field";
import { FieldType } from "../src/core/fieldType";

test("Email field must contain valid email address", () => {
  const table = new Table("users", [
    new Field("email", FieldType.Email, true),
  ]);

  table.addRecord({ email: "test@example.com" });
  expect(table.records.length).toBe(1);

  // поганий email
  expect(() => table.addRecord({ email: "wrong-email" })).toThrow();

  // пустий email (але поле обов'язкове)
  expect(() => table.addRecord({ email: "" })).toThrow();
});
