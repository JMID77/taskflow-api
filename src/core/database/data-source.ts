import 'dotenv/config';
import * as dotenv from 'dotenv';
import { join } from 'node:path';
import { DataSource } from 'typeorm';


// Charge manuellement le fichier .env uniquement pour l'exécution du CLI TypeORM
dotenv.config();

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  entities: [join(__dirname, '../../**/*.entity{.ts,.js}')],
  migrations: [join(__dirname, '../../migrations/*{.ts,.js}')],
});