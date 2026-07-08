// Postgres LOCAL para desarrollo (sin Docker ni instalación de sistema).
// Levanta un cluster embebido en .localdb, crea la base "madera" y los roles
// "anon"/"authenticated" que usan las migraciones de RLS (existen en Supabase
// pero no en un Postgres vacío). Mantiene el proceso vivo hasta recibir SIGINT/
// SIGTERM. Uso: `node scripts/dev-db.mjs` (déjalo corriendo en su terminal).
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import path from "node:path";
import pg from "pg";

const DIR = path.resolve(process.cwd(), ".localdb");
const PORT = 5433;

const server = new EmbeddedPostgres({
  databaseDir: DIR,
  user: "postgres",
  password: "postgres",
  port: PORT,
  persistent: true,
});

const yaInicializado = existsSync(path.join(DIR, "PG_VERSION"));
if (!yaInicializado) {
  console.log("Inicializando cluster Postgres local en .localdb …");
  await server.initialise();
}

await server.start();
console.log(`Postgres local escuchando en localhost:${PORT}`);

const admin = new pg.Client({
  host: "localhost",
  port: PORT,
  user: "postgres",
  password: "postgres",
  database: "postgres",
});
await admin.connect();

for (const rol of ["anon", "authenticated"]) {
  const { rowCount } = await admin.query(
    "SELECT 1 FROM pg_roles WHERE rolname = $1",
    [rol],
  );
  if (rowCount === 0) {
    await admin.query(`CREATE ROLE "${rol}"`);
    console.log(`Rol creado: ${rol}`);
  }
}

const { rowCount: existeDb } = await admin.query(
  "SELECT 1 FROM pg_database WHERE datname = $1",
  ["madera"],
);
if (existeDb === 0) {
  await admin.query("CREATE DATABASE madera");
  console.log("Base creada: madera");
}

await admin.end();
console.log(
  "DB_READY postgresql://postgres:postgres@localhost:5433/madera",
);

async function detener() {
  console.log("\nDeteniendo Postgres local …");
  try {
    await server.stop();
  } finally {
    process.exit(0);
  }
}

process.on("SIGINT", detener);
process.on("SIGTERM", detener);

// Mantener el proceso vivo mientras la base debe seguir disponible.
setInterval(() => {}, 1 << 30);
