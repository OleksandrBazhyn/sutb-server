import { FieldType } from "./fieldType";

export class Field {
  constructor(
    public name: string,
    public type: FieldType,
    public isRequired: boolean = false,
    public maxLength?: number,
    public enumValues?: string[],
  ) {}
}
