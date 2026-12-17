import { IsBigIntString } from '../../common/decorators/is-bigint-string.decorator';
import { ConfirmSignedTxDto } from './confirm-signed-tx.dto';

export class UpdateResalePriceDto {
  /**
   * Updated asking price in settlement token smallest units.
   * Must be a positive integer string. The service validates the price against
   * `originalPrice * maxResaleMultiplierBps / 10000` and returns HTTP 400 with
   * a descriptive message if the cap is exceeded — the caller never sees a raw
   * Soroban error for this condition.
   */
  @IsBigIntString()
  price!: string;
}

/** #502 — the signed `list_for_resale` re-listing at `price`. */
export class ConfirmUpdateResalePriceDto extends ConfirmSignedTxDto {
  /**
   * Updated asking price; must match the price encoded in `signedXdr`.
   * The service re-validates the price cap before submitting to chain.
   */
  @IsBigIntString()
  price!: string;
}
