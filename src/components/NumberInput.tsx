import React from 'react';
import { TextInput, TextInputProps } from 'react-native';
import { onlyNumbers } from '../utils/masks';

type Props = Omit<TextInputProps, 'value' | 'onChangeText'> & {
  value: string;
  onChangeText: (text: string) => void;
};

/** Somente dígitos (ex.: intervalo em horas). */
export function NumberInput({ value, onChangeText, maxLength = 3, ...rest }: Props) {
  return (
    <TextInput
      {...rest}
      value={value}
      keyboardType="number-pad"
      maxLength={maxLength}
      onChangeText={(t) => onChangeText(onlyNumbers(t, maxLength))}
    />
  );
}
