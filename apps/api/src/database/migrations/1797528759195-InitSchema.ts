import { MigrationInterface, QueryRunner } from "typeorm";

export class InitSchema1797528759195 implements MigrationInterface {
    name = 'InitSchema1797528759195'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."user_role" AS ENUM('USER', 'ADMIN')`);
        await queryRunner.query(`CREATE TABLE "users" ("id" SERIAL NOT NULL, "username" character varying(30) NOT NULL, "password_hash" character varying(255) NOT NULL, "full_name" character varying(100) NOT NULL, "phone" character varying(15) NOT NULL, "role" "public"."user_role" NOT NULL DEFAULT 'USER', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710" UNIQUE ("username"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "venues" ("id" SERIAL NOT NULL, "name" character varying(150) NOT NULL, "sport" character varying(50) NOT NULL, "city" character varying(100) NOT NULL, "address" character varying(255) NOT NULL, "price_per_slot" integer NOT NULL, "description" text, "image_url" character varying(500), "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_cb0f885278d12384eb7a81818be" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "venues_sport_city_idx" ON "venues" ("sport", "city") `);
        await queryRunner.query(`CREATE TABLE "venue_slots" ("id" SERIAL NOT NULL, "venue_id" integer NOT NULL, "starts_at" TIMESTAMP WITH TIME ZONE NOT NULL, "ends_at" TIMESTAMP WITH TIME ZONE NOT NULL, "is_blocked" boolean NOT NULL DEFAULT false, CONSTRAINT "venue_slots_venue_id_starts_at_key" UNIQUE ("venue_id", "starts_at"), CONSTRAINT "venue_slots_time_check" CHECK ("ends_at" > "starts_at"), CONSTRAINT "PK_0565cb23a38f505ede012955855" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."booking_status" AS ENUM('CONFIRMED', 'CANCELLED')`);
        await queryRunner.query(`CREATE TABLE "bookings" ("id" SERIAL NOT NULL, "user_id" integer NOT NULL, "slot_id" integer NOT NULL, "status" "public"."booking_status" NOT NULL DEFAULT 'CONFIRMED', "amount" integer NOT NULL, "player_name" character varying(100) NOT NULL, "player_phone" character varying(15) NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "cancelled_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_bee6805982cc1e248e94ce94957" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "one_active_booking_per_slot" ON "bookings" ("slot_id") WHERE "status" = 'CONFIRMED'`);
        await queryRunner.query(`CREATE INDEX "bookings_user_id_idx" ON "bookings" ("user_id") `);
        await queryRunner.query(`ALTER TABLE "venue_slots" ADD CONSTRAINT "FK_49d7943b171f6ddf7f3b333e023" FOREIGN KEY ("venue_id") REFERENCES "venues"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "bookings" ADD CONSTRAINT "FK_64cd97487c5c42806458ab5520c" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "bookings" ADD CONSTRAINT "FK_409d5b76fb2b0501a8c72dd4eeb" FOREIGN KEY ("slot_id") REFERENCES "venue_slots"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "bookings" DROP CONSTRAINT "FK_409d5b76fb2b0501a8c72dd4eeb"`);
        await queryRunner.query(`ALTER TABLE "bookings" DROP CONSTRAINT "FK_64cd97487c5c42806458ab5520c"`);
        await queryRunner.query(`ALTER TABLE "venue_slots" DROP CONSTRAINT "FK_49d7943b171f6ddf7f3b333e023"`);
        await queryRunner.query(`DROP INDEX "public"."bookings_user_id_idx"`);
        await queryRunner.query(`DROP INDEX "public"."one_active_booking_per_slot"`);
        await queryRunner.query(`DROP TABLE "bookings"`);
        await queryRunner.query(`DROP TYPE "public"."booking_status"`);
        await queryRunner.query(`DROP TABLE "venue_slots"`);
        await queryRunner.query(`DROP INDEX "public"."venues_sport_city_idx"`);
        await queryRunner.query(`DROP TABLE "venues"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP TYPE "public"."user_role"`);
    }

}
