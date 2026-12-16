import { StrKey } from '@stellar/stellar-sdk';
import { createOrganization } from './org.factory';
import { createUser } from './user.factory';

describe('test factories', () => {
  describe('createOrganization', () => {
    it('generates a valid Ed25519 Stellar public key for stellarAccount', () => {
      const org = createOrganization();
      expect(StrKey.isValidEd25519PublicKey(org.stellarAccount)).toBe(true);
    });

    it('generates a unique stellarAccount on each call', () => {
      const a = createOrganization();
      const b = createOrganization();
      expect(a.stellarAccount).not.toBe(b.stellarAccount);
    });

    it('accepts an override for stellarAccount', () => {
      const key = 'GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN';
      const org = createOrganization({ stellarAccount: key });
      expect(org.stellarAccount).toBe(key);
    });
  });

  describe('createUser', () => {
    it('defaults stellarPublicKey to null', () => {
      const user = createUser();
      expect(user.stellarPublicKey).toBeNull();
    });

    it('accepts a valid Stellar public key override', () => {
      const { Keypair } = require('@stellar/stellar-sdk');
      const key = Keypair.random().publicKey();
      const user = createUser({ stellarPublicKey: key });
      expect(user.stellarPublicKey).toBe(key);
      expect(StrKey.isValidEd25519PublicKey(key)).toBe(true);
    });
  });
});
