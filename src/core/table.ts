import { Field } from "./field";
import { Record } from "./record";
import { Cell } from "./cell";
import { RecordData } from "./types";
import { Logger } from "./logger";

// type-only імпорти для фільтрів (індивідуальна операція)
import type { SimpleFilterExpression } from "./filters/SimpleFilterExpression";
import type { CompositeFilterExpression } from "./filters/CompositeFilterExpression";

export class Table {
  public records: Record[] = [];
  public nextId = 1; // автоінкремент ідентифікаторів

  constructor(
    public name: string,
    public fields: Field[],
  ) {}

  // Валідація запису згідно з типами полів
  private validateRecord(data: RecordData): string[] {
    const errors: string[] = [];

    for (const field of this.fields) {
      const raw = data[field.name];

      // Обов'язковість
      if (field.isRequired && (raw === null || raw === undefined || raw === "")) {
        errors.push(`Поле "${field.name}" є обов'язковим.`);
        continue;
      }

      // Якщо значення немає і поле не обов'язкове – ок
      if (raw === null || raw === undefined || raw === "") {
        continue;
      }

      const value = raw as unknown;

      switch (field.type) {
        case "integer": {
          const num = Number(value);
          if (!Number.isInteger(num)) {
            errors.push(`Поле "${field.name}" повинно бути цілим числом.`);
          }
          break;
        }

        case "real": {
          const num = Number(value);
          if (Number.isNaN(num)) {
            errors.push(`Поле "${field.name}" повинно бути числом (real).`);
          }
          break;
        }

        case "char": {
          const str = String(value);
          if (str.length !== 1) {
            errors.push(`Поле "${field.name}" повинно містити рівно 1 символ.`);
          }
          break;
        }

        case "email": {
          const str = String(value);
          const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRe.test(str)) {
            errors.push(`Поле "${field.name}" повинно містити коректну email-адресу.`);
          }
          break;
        }

        case "enum": {
          const str = String(value);
          if (!field.enumValues || field.enumValues.length === 0) {
            errors.push(`Поле "${field.name}" має тип enum, але не має значень.`);
          } else if (!field.enumValues.includes(str)) {
            errors.push(
              `Поле "${field.name}" повинно бути одним з: ${field.enumValues.join(", ")}.`,
            );
          }
          break;
        }

        case "string":
        default: {
          const str = String(value);
          if (field.maxLength !== undefined && str.length > field.maxLength) {
            errors.push(
              `Поле "${field.name}" повинно містити не більше ${field.maxLength} символів.`,
            );
          }
          break;
        }
      }
    }

    return errors;
  }

  addRecord(data: RecordData): Record {
    const errors = this.validateRecord(data);
    if (errors.length > 0) {
      const msg = `Помилка валідації при додаванні запису до таблиці "${this.name}": ${errors.join(
        "; ",
      )}`;
      Logger.error(msg);
      throw new Error(errors.join(" "));
    }

    const id = this.nextId++;
    const cells = new Map<string, Cell>();

    for (const field of this.fields) {
      if (Object.prototype.hasOwnProperty.call(data, field.name)) {
        const value = (data as RecordData)[field.name];
        cells.set(field.name, new Cell(field, value));
      } else {
        cells.set(field.name, new Cell(field, null));
      }
    }

    const record = new Record(id, cells);
    this.records.push(record);
    Logger.info(`До таблиці "${this.name}" додано запис id=${id}.`);

    return record;
  }

  sortByField(fieldName: string, asc: boolean): void {
    const field = this.fields.find(f => f.name === fieldName);
    if (!field) {
      throw new Error(`Поле "${fieldName}" не знайдено у таблиці "${this.name}".`);
    }

    this.records.sort((a, b) => {
      const av = a.getValue(fieldName) as unknown;
      const bv = b.getValue(fieldName) as unknown;

      if (av == null && bv == null) return 0;
      if (av == null) return asc ? 1 : -1;
      if (bv == null) return asc ? -1 : 1;

      if (typeof av === "string" && typeof bv === "string") {
        return asc ? av.localeCompare(bv) : bv.localeCompare(av);
      }

      const na = Number(av);
      const nb = Number(bv);

      if (!Number.isNaN(na) && !Number.isNaN(nb)) {
        return asc ? na - nb : nb - na;
      }

      const sa = String(av);
      const sb = String(bv);
      return asc ? sa.localeCompare(sb) : sb.localeCompare(sa);
    });

    Logger.info(
      `Таблиця "${this.name}" відсортована за полем "${fieldName}" у порядку ${
        asc ? "зростання" : "спадання"
      }.`,
    );
  }

  filterByExpression(
    expr:
      | { matches(record: Record): boolean }
      | SimpleFilterExpression
      | CompositeFilterExpression,
  ): Record[] {
    return this.records.filter(r => (expr as any).matches(r));
  }
}
