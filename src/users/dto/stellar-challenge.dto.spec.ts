import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { StellarChallengeDto } from './stellar-challenge.dto';

const VALID_KEY = 'GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7';

function build(overrides: Record<string, unknown> = {}) {
  return plainToInstance(StellarChallengeDto, {
    stellarPublicKey: VALID_KEY,
    purpose: 'wallet-connect',
    ...overrides,
  });
}

async function invalidProperties(dto: object) {
  return (await validate(dto)).map((e) => e.property);
}

describe('StellarChallengeDto', () => {
  describe('valid payloads', () => {
    it('accepts a valid public key with wallet-connect purpose', async () => {
      expect(await validate(build())).toHaveLength(0);
    });

    it('accepts organization-account as a purpose', async () => {
      expect(
        await validate(build({ purpose: 'organization-account' })),
      ).toHaveLength(0);
    });
  });

  describe('invalid payloads', () => {
    it('rejects a missing stellarPublicKey', async () => {
      expect(
        await invalidProperties(build({ stellarPublicKey: undefined })),
      ).toContain('stellarPublicKey');
    });

    it('rejects a placeholder key that fails the Ed25519 checksum', async () => {
      expect(
        await invalidProperties(build({ stellarPublicKey: 'G' + 'A'.repeat(55) })),
      ).toContain('stellarPublicKey');
    });

    it('rejects a contract address (C...) where a public key belongs', async () => {
      expect(
        await invalidProperties(
          build({
            stellarPublicKey:
              'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC',
          }),
        ),
      ).toContain('stellarPublicKey');
    });

    it('rejects an unknown purpose', async () => {
      expect(
        await invalidProperties(build({ purpose: 'admin-override' })),
      ).toContain('purpose');
    });

    it('rejects a missing purpose', async () => {
      expect(
        await invalidProperties(build({ purpose: undefined })),
      ).toContain('purpose');
    });
  });
});
