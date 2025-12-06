import { Field } from "../field";

export interface ValidationResult {
    isValid: boolean;
    errors: string[];
}

export interface IValidator {
    validate(value: unknown, field: Field): ValidationResult;
}