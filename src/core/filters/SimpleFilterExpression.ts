import { Record } from "../record"

export class SimpleFilterExpression {
    constructor(
        public fieldName: string,
        public operator: string,
        public value: unknown
    ) {}

    matches(record: Record): boolean {
        const cell = record.cells.get(this.fieldName);
        if (!cell) return false;
        const v = cell.value as any;
        const cmp = this.value as any;

        switch (this.operator) {
            case "=": return v == cmp;
            case "!=": return v != cmp;
            case ">": return v > cmp;
            case "<": return v < cmp;
            case ">=": return v >= cmp;
            case "<=": return v <= cmp;
            case "LIKE": return String(v).includes(String(cmp));
            default: return false;
        }
    }
}
