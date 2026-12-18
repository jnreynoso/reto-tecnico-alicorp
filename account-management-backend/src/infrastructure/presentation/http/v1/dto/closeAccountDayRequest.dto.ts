import { IsInt, Matches } from 'class-validator';

export class CloseAccountDayRequestDto {
  @IsInt({ message: 'El saldo final debe estar en centavos enteros.' })
  closingBalanceInCents!: number;

  @Matches(/^[A-Z]{3}$/, { message: 'La moneda debe tener tres letras mayúsculas.' })
  currency!: string;
}
