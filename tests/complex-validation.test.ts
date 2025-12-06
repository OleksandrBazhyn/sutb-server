import { Table } from "../src/core/table";
import { Field } from "../src/core/field";
import { FieldType } from "../src/core/fieldType";

test("Complex validation: enum + email + string length + required", () => {
  const table = new Table("accounts", [
    new Field("email", FieldType.Email, true),
    new Field("role", FieldType.Enum, true, undefined, ["admin", "user"]),
    new Field("nickname", FieldType.String, false, 8),
  ]);

  // Коректний запис
  table.addRecord({
    email: "valid@mail.com",
    role: "admin",
    nickname: "Alex123"
  });

  expect(table.records.length).toBe(1);

  // Поганий email
  expect(() =>
    table.addRecord({ email: "wrong-mail", role: "user", nickname: "Ok" })
  ).toThrow();

  // Неіснуючий enum
  expect(() =>
    table.addRecord({ email: "t@t.com", role: "superadmin", nickname: "Ok" })
  ).toThrow();

  // Занадто довгий
  expect(() =>
    table.addRecord({ email: "t@t.com", role: "user", nickname: "VeryLongName" })
  ).toThrow();

  // Пропущений email
  expect(() =>
    table.addRecord({ role: "admin", nickname: "Nick" })
  ).toThrow();
});
