import { FieldType } from "../fieldType";
import { Field } from "../field";
import { IValidator, ValidationResult } from "./IValidator";

export class IntegerValidator implements IValidator {
    validate(value: unknown, field: Field): ValidationResult {
        const errors: string[] = [];
        if (value === null || value === undefined || value === "") {
            if (field.isRequired) errors.push(`${field.name} value required.`);
        } else if (!Number.isInteger(Number(value))) {
            errors.push(`${field.name} must be an integer.`);
        }
        return { isValid: errors.length === 0, errors };
    }
}

export class RealValidator implements IValidator {
    validate(value: unknown, field: Field): ValidationResult {
        const errors: string[] = [];
        if (value === null || value === undefined || value === "") {
            if (field.isRequired) errors.push(`${field.name} value required.`);
        } else if (isNaN(Number(value))) {
            errors.push(`${field.name} must be a real number.`);
        }
        return { isValid: errors.length === 0, errors };
    }
}

export class CharValidator implements IValidator {
    validate(value: unknown, field: Field): ValidationResult {
        const errors: string[] = [];
        if (value === null || value === undefined || value === "") {
            if (field.isRequired) errors.push(`${field.name} value required.`);
        } else if (String(value).length !== 1) {
            errors.push(`${field.name} must be a single character.`);
        }
        return { isValid: errors.length === 0, errors };
    }
}

export class StringValidator implements IValidator {
    validate(value: unknown, field: Field): ValidationResult {
        const errors: string[] = [];
        if (value === null || value === undefined || value === "") {
            if (field.isRequired) errors.push(`${field.name} value required.`);
        } else {
            const str = String(value);
            if (field.maxLength && str.length > field.maxLength) {
                errors.push(`${field.name} must not exceed ${field.maxLength} characters.`);
            }
        }
        return { isValid: errors.length === 0, errors };
    }
}

export class EnumValidator implements IValidator {
    validate(value: unknown, field: Field): ValidationResult {
        const errors: string[] = [];
        if (!field.enumValues || field.enumValues.length === 0) {
            return { isValid: true, errors };
        }
        if (!field.enumValues.includes(String(value))) {
            errors.push(`${field.name} must be one of: ${field.enumValues.join(", ")}.`);
        }
        return { isValid: errors.length === 0, errors };
    }
}

export class EmailValidator implements IValidator {
    validate(value: unknown, field: Field): ValidationResult {
        const errors: string[] = [];
        if (value === null || value === undefined || value === "") {
            if (field.isRequired) errors.push(`${field.name} value required.`);
            return { isValid: errors.length === 0, errors };
        }
        const str = String(value);
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(str)) {
            errors.push(`${field.name} must be a valid email address.`);
        }
        return { isValid: errors.length === 0, errors };
    }
}

export class ValidationFactory {
    static getValidator(type: FieldType): IValidator {
        switch (type) {
            case FieldType.Integer: return new IntegerValidator();
            case FieldType.Real: return new RealValidator();
            case FieldType.Char: return new CharValidator();
            case FieldType.String: return new StringValidator();
            case FieldType.Enum: return new EnumValidator();
            case FieldType.Email: return new EmailValidator();
            default: throw new Error("Unknown field type");
        }
    }
}
