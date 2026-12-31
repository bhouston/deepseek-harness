import { existsSync } from 'node:fs';

const built = existsSync('packages/util/brand/lib/types/index.d.ts')
  && existsSync('packages/util/time/lib/types/index.d.ts');

export default {
  project: built ? './verifyscript-built.tsconfig.json' : './verifyscript.tsconfig.json',
};
