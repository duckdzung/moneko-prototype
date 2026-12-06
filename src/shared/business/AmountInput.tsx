import type { ComponentPropsWithRef } from 'react';
import { Input } from '../ui/Controls';
import { formatDigits, amountDigits } from './money';

type AmountInputProps = Omit<ComponentPropsWithRef<'input'>, 'type' | 'value' | 'defaultValue' | 'onChange' | 'inputMode'> & {
  digits: string;
  onDigitsChange: (digits: string) => void;
  digitLimit?: number;
  groupSeparator?: string;
};

export function AmountInput({ digits, onDigitsChange, digitLimit, groupSeparator, ...props }: AmountInputProps) {
  return <Input {...props} inputMode="numeric" value={formatDigits(digits, groupSeparator)} onChange={event => onDigitsChange(amountDigits(event.target.value, digitLimit))} />;
}
