/**
 * Compile-time guard: `tsc` fails if a code in PERMISSIONS has no catalog
 * entry, or if the catalog lists a code that PERMISSIONS doesn't define.
 * Nothing here runs at runtime.
 */
import type { PERMISSIONS } from "./constants";
import type { CatalogCode } from "./catalog";

type P = typeof PERMISSIONS;
type DefinedCode = { [F in keyof P]: P[F][keyof P[F]] }[keyof P];

type MissingFromCatalog = Exclude<DefinedCode, CatalogCode>;
type UnknownInCatalog = Exclude<CatalogCode, DefinedCode>;

// If either of these errors, the message names the offending codes.
export const _everyCodeHasCatalogEntry: [MissingFromCatalog] extends [never]
  ? true
  : MissingFromCatalog = true;
export const _catalogHasNoUnknownCodes: [UnknownInCatalog] extends [never]
  ? true
  : UnknownInCatalog = true;
