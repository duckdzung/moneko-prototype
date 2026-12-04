import type { ComponentPropsWithRef } from 'react';
import { Input } from '../ui/Controls';
import { formatDigits, amountDigits } from './money';

type AmountInputProps = Omit<ComponentPropsWithRef<'input'>, 'type' | 'value' | 'defaultValue' | 'onChange' | 'inputMode'> & {
  digits: string;
  onDigitsChange: (digits: string) => void;
  digitLimit?: number;
};

export function AmountInput({ digits, onDigitsChange, digitLimit, ...props }: AmountInputProps) {
  return <Input {...props} inputMode="numeric" value={formatDigits(digits)} onChange={event => onDigitsChange(amountDigits(event.target.value, digitLimit))} />;
}
