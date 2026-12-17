/** DataSource for the TypeORM CLI (migration:generate / run / revert) and the seed script. */
import 'dotenv/config';
import { DataSource } from 'typeorm';
import { typeOrmOptions } from './typeorm.options';

export default new DataSource(typeOrmOptions(process.env.DATABASE_URL));
