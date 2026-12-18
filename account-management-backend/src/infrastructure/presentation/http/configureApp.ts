import {
  type INestApplication,
  UnprocessableEntityException,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { AccountDayErrorFilter } from './accountDayError.filter.js';
import { HttpErrorFilter } from './httpError.filter.js';

/** What the API and its tests share: the version in the URL, the validation of what comes in and the errors. */
export function configureApp(app: INestApplication): void {
  app.enableVersioning({ type: VersioningType.URI });
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      exceptionFactory: (errors) =>
        new UnprocessableEntityException({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'La solicitud contiene datos inválidos.',
            details: errors.flatMap((error) => Object.values(error.constraints ?? {})),
          },
        }),
    }),
  );
  app.useGlobalFilters(new HttpErrorFilter(), new AccountDayErrorFilter());
}
