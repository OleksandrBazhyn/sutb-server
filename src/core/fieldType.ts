export enum FieldType {
  Integer = "integer",
  Real = "real",
  String = "string",
  Char = "char",
  Email = "email",
  Enum = "enum",
}

export function fieldTypeFromString(value: string): FieldType {
  const normalized = value.toLowerCase().trim();

  switch (normalized) {
    case "int":
    case "integer":
      return FieldType.Integer;
    case "real":
    case "float":
    case "double":
      return FieldType.Real;
    case "char":
      return FieldType.Char;
    case "email":
      return FieldType.Email;
    case "enum":
      return FieldType.Enum;
    case "string":
    default:
      return FieldType.String;
  }
}
