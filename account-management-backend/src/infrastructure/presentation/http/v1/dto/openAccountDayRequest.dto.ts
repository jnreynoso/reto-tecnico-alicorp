import { IsDateString, IsInt, Matches } from 'class-validator';

export class OpenAccountDayRequestDto {
  @Matches(/^\d{6,20}$/, { message: 'La cuenta debe tener entre 6 y 20 dígitos.' })
  accountNumber!: string;

  /** The day, `YYYY-MM-DD`. */
  @Matches(/^(?!0000)\d{4}-\d{2}-\d{2}$/, { message: 'La fecha debe tener el formato AAAA-MM-DD.' })
  @IsDateString({ strict: true }, { message: 'La fecha debe ser un día válido del calendario.' })
  date!: string;

  /** Whole cents of the currency; it can be negative when the account starts overdrawn. */
  @IsInt({ message: 'El saldo inicial debe estar en centavos enteros.' })
  openingBalanceInCents!: number;

  @Matches(/^[A-Z]{3}$/, { message: 'La moneda debe tener tres letras mayúsculas.' })
  currency!: string;
}
