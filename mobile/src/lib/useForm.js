import { useState } from 'react';
import { validate } from './validation';

/** Form helper: values, per-field errors (client + server), validate-on-blur. Same rules as the web app. */
export default function useForm(initial, schema) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});

  const set = (name) => (value) => {
    const next = { ...values, [name]: value };
    setValues(next);
    if (errors[name]) {
      const msg = schema[name]?.(next[name], next);
      setErrors((prev) => ({ ...prev, [name]: msg || undefined }));
    }
  };

  const blur = (name) => () => {
    const msg = schema[name]?.(values[name], values);
    setErrors((prev) => ({ ...prev, [name]: msg || undefined }));
  };

  /** Props for a <Field>: value, onChangeText, onBlur, error. */
  const field = (name) => ({ value: values[name], onChangeText: set(name), onBlur: blur(name), error: errors[name] });

  const validateAll = () => {
    const errs = validate(values, schema);
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  return { values, setValues, errors, setErrors, set, field, validateAll };
}
