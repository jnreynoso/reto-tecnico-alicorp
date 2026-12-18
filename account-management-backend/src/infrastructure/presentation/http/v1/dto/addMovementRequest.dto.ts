import { MOVEMENT_KINDS, type MovementKind } from '@domain/entities/index.js';
import { IsIn, IsInt, IsString, Matches, MaxLength, Min } from 'class-validator';

export class AddMovementRequestDto {
  @IsIn(MOVEMENT_KINDS, { message: 'El tipo debe ser CREDIT o DEBIT.' })
  kind!: MovementKind;

  /** Whole cents, always positive: the kind says whether it comes in or goes out. */
  @IsInt({ message: 'El importe debe estar en centavos enteros.' })
  @Min(1, { message: 'El importe debe ser positivo.' })
  amountInCents!: number;

  @Matches(/^[A-Z]{3}$/, { message: 'La moneda debe tener tres letras mayúsculas.' })
  currency!: string;

  @IsString({ message: 'La descripción debe ser texto.' })
  @Matches(/\S/, { message: 'La descripción no puede estar vacía.' })
  @MaxLength(200, { message: 'La descripción no puede superar 200 caracteres.' })
  description!: string;
}
