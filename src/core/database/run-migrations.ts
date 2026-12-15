import dataSource from './data-source';

async function runMigrations(): Promise<void> {
  await dataSource.initialize();

  try {
    const executedMigrations = await dataSource.runMigrations();
    if (executedMigrations.length === 0) {
      console.log('No migrations were pending.');
      return;
    }

    console.log(`Applied migrations: ${executedMigrations.map(({ name }) => name).join(', ')}`);
  } finally {
    await dataSource.destroy();
  }
}

void runMigrations().catch((error: unknown) => {
  const details = error instanceof Error ? error.stack ?? error.message : String(error);
  console.error(`Migration run failed: ${details}`);
  process.exitCode = 1;
});
