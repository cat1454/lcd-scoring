#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/5edd994e9835495ace205b03973aee759dec1e3558141f74453323db80a015fe/contract';
import endContract from '../../snapshots/5edd994e9835495ace205b03973aee759dec1e3558141f74453323db80a015fe/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/bec08cf5c309f4b02c9612616035446af88da82a0f1387295cfcb82083eb0c35/contract';
import startContract from '../../snapshots/bec08cf5c309f4b02c9612616035446af88da82a0f1387295cfcb82083eb0c35/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      ...this.renameColumn({
        schema: 'public',
        table: 'EvidenceLink',
        column: 'evidenceName',
        to: 'evidenceNames',
      }),
      this.addColumn({
        schema: 'public',
        table: 'DossierSubmission',
        column: col('withdrawalReason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'DossierSubmission',
        column: col('withdrawnAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'DossierSubmission',
        column: col('withdrawnById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'EvidenceLink',
        column: 'evidenceNames',
        type: 'text[]',
        // Link cũ có một loại thì thành danh sách một loại; chưa ghi loại thì thành danh sách rỗng.
        using: sql`array_remove(ARRAY["evidenceNames"], NULL)`,
      }),
      this.setNotNull({ schema: 'public', table: 'EvidenceLink', column: 'evidenceNames' }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'DossierSubmission',
        constraint: 'dossier_submission_withdrawal_complete_2bf64d8d',
        expression: sql`num_nulls("withdrawnAt", "withdrawnById", "withdrawalReason") IN (0, 3)`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'DossierSubmission',
        constraint: 'dossier_submission_withdrawal_reason_eb226ef1',
        expression: sql`"withdrawalReason" ~ '[^[:space:]]'`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'EvidenceLink',
        constraint: 'EvidenceLink_evidenceNames_elem_not_null_7bf6e097',
        expression: sql`array_position("evidenceNames", NULL) IS NULL`,
      }),
      this.createIndex({
        schema: 'public',
        table: 'DossierSubmission',
        index: 'DossierSubmission_withdrawnById_idx_d6a95bf8',
        columns: ['withdrawnById'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'DossierSubmission',
        foreignKey: {
          name: 'DossierSubmission_withdrawnById_fkey',
          columns: ['withdrawnById'],
          references: { schema: 'public', table: 'Account', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
