export interface CheckResult {
  /** The value failed. */ hasError: boolean;
  /** Why it failed. */ errorMessage?: string }
type Data = Record<string, any>;
type Rule<V> = {
  /** Returns true when the value passes. */ test: (value: V, data: Data) => boolean | CheckResult | Promise<boolean | CheckResult>;
  /** Error text when it fails. */ message: string;
  /** The test returns a promise. */ async?: boolean;
  /** Runs before the other rules. */ priority?: boolean };

const isEmpty = (v: unknown) => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length);

export class Type<V = any> {
  protected rules: Rule<V>[] = [];
  private required: {
  /** Error text when it fails. */ message: string;
  /** Ignores leading and trailing spaces. */ trim: boolean } | null = null;
  constructor(typeCheck?: (v: any) => boolean, typeMessage?: string) {
    if (typeCheck) this.rules.push({ test: typeCheck, message: typeMessage! });
  }
  isRequired(message = 'This field is required', trim = true) { this.required = { message, trim }; return this; }
  addRule(test: Rule<V>['test'], message = 'Invalid value', priority = false) {
    if (priority) this.rules.unshift({ test, message, priority }); else this.rules.push({ test, message });
    return this;
  }
  /** A rule that only runs through `checkAsync`. */
  addAsyncRule(test: Rule<V>['test'], message = 'Invalid value') { this.rules.push({ test, message, async: true }); return this; }
  private precheck(value: V): CheckResult | null {
    const blank = isEmpty(value) || (this.required?.trim && typeof value === 'string' && !value.trim());
    if (!blank) return null;
    return this.required ? { hasError: true, errorMessage: this.required.message } : { hasError: false };
  }
  private result(out: boolean | CheckResult, message: string): CheckResult | null {
    if (typeof out === 'object') return out.hasError ? { hasError: true, errorMessage: out.errorMessage ?? message } : null;
    return out ? null : { hasError: true, errorMessage: message };
  }
  check(value: V, data: Data = {}): CheckResult {
    const early = this.precheck(value);
    if (early) return early;
    for (const rule of this.rules) {
      if (rule.async) continue;
      const failed = this.result(rule.test(value, data) as boolean | CheckResult, rule.message);
      if (failed) return failed;
    }
    return { hasError: false };
  }
  async checkAsync(value: V, data: Data = {}): Promise<CheckResult> {
    const early = this.precheck(value);
    if (early) return early;
    for (const rule of this.rules) {
      const failed = this.result(await rule.test(value, data), rule.message);
      if (failed) return failed;
    }
    return { hasError: false };
  }
}

class StringSchema extends Type<any> {
  isEmail(m = 'Enter a valid email') { return this.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, m); }
  isURL(m = 'Enter a valid URL') { return this.pattern(/^(https?|ftp):\/\/[^\s/$.?#].[^\s]*$/i, m); }
  pattern(re: RegExp, m = 'Invalid format') { return this.addRule(v => new RegExp(re).test(String(v)), m); }
  isOneOf(items: string[], m = 'Invalid value') { return this.addRule(v => items.includes(v), m); }
  containsLetter(m = 'Must contain a letter') { return this.pattern(/[a-zA-Z]/, m); }
  containsUppercaseLetter(m = 'Must contain an uppercase letter') { return this.pattern(/[A-Z]/, m); }
  containsLowercaseLetter(m = 'Must contain a lowercase letter') { return this.pattern(/[a-z]/, m); }
  containsNumber(m = 'Must contain a number') { return this.pattern(/[0-9]/, m); }
  minLength(n: number, m = `Use at least ${n} characters`) { return this.addRule(v => String(v).length >= n, m); }
  maxLength(n: number, m = `Use at most ${n} characters`) { return this.addRule(v => String(v).length <= n, m); }
  rangeLength(a: number, b: number, m = `Use ${a} to ${b} characters`) { return this.minLength(a, m).maxLength(b, m); }
}
class NumberSchema extends Type<any> {
  isInteger(m = 'Enter a whole number') { return this.addRule(v => Number.isInteger(Number(v)), m); }
  min(n: number, m = `Must be at least ${n}`) { return this.addRule(v => Number(v) >= n, m); }
  max(n: number, m = `Must be at most ${n}`) { return this.addRule(v => Number(v) <= n, m); }
  range(a: number, b: number, m = `Must be between ${a} and ${b}`) { return this.min(a, m).max(b, m); }
  isOneOf(items: number[], m = 'Invalid value') { return this.addRule(v => items.includes(Number(v)), m); }
}
class ArraySchema extends Type<any> {
  of(item: Type, m?: string) {
    return this.addRule((list: any[], data) => {
      for (const v of list) { const r = item.check(v, data); if (r.hasError) return { hasError: true, errorMessage: m ?? r.errorMessage }; }
      return true;
    });
  }
  minLength(n: number, m = `Choose at least ${n}`) { return this.addRule(v => v.length >= n, m); }
  maxLength(n: number, m = `Choose at most ${n}`) { return this.addRule(v => v.length <= n, m); }
  unrepeatable(m = 'Values must be unique') { return this.addRule(v => new Set(v).size === v.length, m); }
}
class DateSchema extends Type<any> {
  min(d: Date, m = 'Date is too early') { return this.addRule(v => new Date(v) >= d, m); }
  max(d: Date, m = 'Date is too late') { return this.addRule(v => new Date(v) <= d, m); }
  range(a: Date, b: Date, m = 'Date is out of range') { return this.min(a, m).max(b, m); }
}

export const StringType = (m = 'Enter text') => new StringSchema(v => typeof v === 'string', m);
export const NumberType = (m = 'Enter a number') => new NumberSchema(v => !Number.isNaN(Number(v)), m);
export const BooleanType = (m = 'Must be true or false') => new Type<any>(v => typeof v === 'boolean', m);
export const ArrayType = (m = 'Must be a list') => new ArraySchema(v => Array.isArray(v), m);
export const DateType = (m = 'Enter a valid date') => new DateSchema(v => !Number.isNaN(new Date(v).getTime()), m);
export const ObjectType = (m = 'Must be an object') => new Type<any>(v => typeof v === 'object', m);
export const MixedType = () => new Type<any>();

export class SchemaModel {
  constructor(public fields: Record<string, Type>) {}
  getSchemaSpec() { return this.fields; }
  checkForField(name: string, data: Data): CheckResult { return this.fields[name]?.check(data[name], data) ?? { hasError: false }; }
  checkForFieldAsync(name: string, data: Data): Promise<CheckResult> { return this.fields[name]?.checkAsync(data[name], data) ?? Promise.resolve({ hasError: false }); }
  check(data: Data) { return Object.fromEntries(Object.keys(this.fields).map(k => [k, this.checkForField(k, data)])); }
}
export const Model = (fields: Record<string, Type>) => new SchemaModel(fields);
export const Schema = { Model, Types: { StringType, NumberType, BooleanType, ArrayType, DateType, ObjectType, MixedType } };
