/** Validações e máscaras simples dos campos do formulário. */

export function isValidTime(v: string) {
  const m = /^(\d{2}):(\d{2})$/.exec(v);
  return !!m && Number(m[1]) <= 23 && Number(m[2]) <= 59;
}

/** Mantém só dígitos, limitando o tamanho. */
export function onlyNumbers(v: string, maxLength = 3) {
  return v.replace(/\D/g, '').slice(0, maxLength);
}
