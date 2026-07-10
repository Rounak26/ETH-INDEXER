import { describe, it, expect } from "vitest";
import { mnemonicToSeedSync, wordlists } from "bip39";
import { MNUENOMICS } from "../src/config.js";
describe("config", () => {
    it("exposes a mnemonic string", () => {
        expect(typeof MNUENOMICS).toBe("string");
        expect(MNUENOMICS.trim().length).toBeGreaterThan(0);
    });
    it("is a 12-word mnemonic", () => {
        expect(MNUENOMICS.trim().split(/\s+/)).toHaveLength(12);
    });
    it("uses only words from the BIP-39 English wordlist", () => {
        const english = wordlists.english;
        for (const word of MNUENOMICS.trim().split(/\s+/)) {
            expect(english).toContain(word);
        }
    });
    it("derives a deterministic 64-byte seed", () => {
        const seed = mnemonicToSeedSync(MNUENOMICS);
        expect(seed).toHaveLength(64);
        expect(mnemonicToSeedSync(MNUENOMICS).equals(seed)).toBe(true);
    });
});
//# sourceMappingURL=config.test.js.map