import { Record } from "../record"

export class CompositeFilterExpression {
    constructor(
        public logicalOperator: "AND" | "OR",
        public expressions: { matches(record: Record): boolean } []
    ) {}

    matches(record: Record): boolean {
        if (this.logicalOperator === "AND") {
            return this.expressions.every(e => e.matches(record));
        }
        if (this.logicalOperator === "OR") {
            return this.expressions.some(e => e.matches(record));
        }
        return false;
    }
}
