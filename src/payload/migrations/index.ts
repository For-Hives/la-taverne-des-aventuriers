import * as migration_20261230_182945_initiale from './20261230_182945_initiale';

export const migrations = [
  {
    up: migration_20261230_182945_initiale.up,
    down: migration_20261230_182945_initiale.down,
    name: '20261230_182945_initiale'
  },
];
