import { Cell } from "./cell";

export class Record {
  constructor(
    public id: number,
    public cells: Map<string, Cell>,
  ) {}

  getValue(fieldName: string): unknown {
    const cell = this.cells.get(fieldName);
    return cell ? cell.value : undefined;
  }
}
