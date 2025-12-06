import { Field } from "./field";

export class Cell {
  constructor(
    public field: Field,
    public value: unknown,
  ) {}
}
