import { IsDateString, Matches } from 'class-validator';

/** Which day of which account the URL talks about. */
export class AccountDayParamsDto {
  @Matches(/^\d{6,20}$/, { message: 'La cuenta debe tener entre 6 y 20 dígitos.' })
  accountNumber!: string;

  /** The day, `YYYY-MM-DD`. */
  @Matches(/^(?!0000)\d{4}-\d{2}-\d{2}$/, { message: 'La fecha debe tener el formato AAAA-MM-DD.' })
  @IsDateString({ strict: true }, { message: 'La fecha debe ser un día válido del calendario.' })
  date!: string;
}
