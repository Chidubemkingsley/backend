import { IsOptional } from 'class-validator';
import { IsBigIntString } from '../../common/decorators/is-bigint-string.decorator';
import { IsFutureDateString } from '../../common/decorators/is-future-date-string.decorator';
import { ConfirmSignedTxDto } from './confirm-signed-tx.dto';

export class ConfirmListForResaleDto extends ConfirmSignedTxDto {
  @IsBigIntString()
  price!: string;

  @IsOptional()
  @IsFutureDateString()
  expiresAt?: string;
}
