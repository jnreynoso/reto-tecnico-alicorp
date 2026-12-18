import { CloseAccountDay } from '@application/usecases/index.js';
import { Body, Controller, Param, Post, Version } from '@nestjs/common';
import { AccountDayDto, AccountDayParamsDto, CloseAccountDayRequestDto } from './dto/index.js';

@Controller('account-days')
export class CloseAccountDayController {
  constructor(private readonly _closeAccountDay: CloseAccountDay) {}

  @Version('1')
  @Post(':accountNumber/:date/closures')
  async close(
    @Param() params: AccountDayParamsDto,
    @Body() body: CloseAccountDayRequestDto,
  ): Promise<AccountDayDto> {
    return new AccountDayDto(
      await this._closeAccountDay.execute({
        accountNumber: params.accountNumber,
        date: params.date,
        closingBalanceInCents: body.closingBalanceInCents,
        currency: body.currency,
      }),
    );
  }
}
