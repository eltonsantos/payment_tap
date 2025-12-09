import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20251205043906 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "ledger" ("id" text not null, "customer_id" text not null, "amount" numeric not null, "currency" text not null default 'USD', "status" text check ("status" in ('pending', 'approved', 'rejected')) not null default 'pending', "tap_charge_id" text null, "tap_redirect_url" text null, "raw_amount" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "ledger_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_ledger_deleted_at" ON "ledger" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "wallet" ("id" text not null, "customer_id" text not null, "balance" numeric not null default 0, "raw_balance" jsonb not null default '{"value":"0","precision":20}', "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "wallet_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_wallet_deleted_at" ON "wallet" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "ledger" cascade;`);

    this.addSql(`drop table if exists "wallet" cascade;`);
  }

}
