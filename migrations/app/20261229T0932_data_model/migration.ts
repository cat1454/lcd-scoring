#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/1692519cf62b21f3de22eeaf4264df45b1eb4317a71bd20b928c27fb1d4ee72b/contract';
import endContract from '../../snapshots/1692519cf62b21f3de22eeaf4264df45b1eb4317a71bd20b928c27fb1d4ee72b/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  primaryKey,
  rawSql,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'Account',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('lastLoginAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('passwordHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('role', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('unitId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('username', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('Account_role_check_d0421459', sql`"role" IN ('doan-truong', 'lcd')`),
          checkExpression(
            'account_role_unit_fe71c502',
            sql`("role" = 'lcd') = ("unitId" IS NOT NULL)`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'Activity',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('dossierId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('heldOn', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('postUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'AuditLog',
        columns: [
          col('action', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('actorId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('entityId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('entityType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('newValue', 'jsonb', { codecRef: { codecId: 'pg/jsonb@1' } }),
          col('oldValue', 'jsonb', { codecRef: { codecId: 'pg/jsonb@1' } }),
          col('reason', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('audit_log_reason_87b7fb92', sql`btrim("reason") <> ''`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'AwardTitle',
        columns: [
          col('code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('criteriaSetId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('minTotalScore', 'numeric(6,2)', {
            codecRef: { codecId: 'pg/numeric-bignumber@1', typeParams: { precision: 6, scale: 2 } },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('position', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('quotaPercent', 'numeric(5,2)', {
            codecRef: { codecId: 'pg/numeric-bignumber@1', typeParams: { precision: 5, scale: 2 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'award_title_quota_feedb6da',
            sql`"quotaPercent" > 0 AND "quotaPercent" <= 100`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'CriteriaSet',
        columns: [
          col('bonusCap', 'numeric(6,2)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1', typeParams: { precision: 6, scale: 2 } },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('finalizedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('finalizedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('periodId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('sourceFileName', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('version', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('criteria_set_bonus_cap_9b03ca30', sql`"bonusCap" >= 0`),
          checkExpression(
            'criteria_set_finalized_pair_7239fc5f',
            sql`("finalizedAt" IS NULL) = ("finalizedById" IS NULL)`,
          ),
          checkExpression('criteria_set_version_positive_efca705d', sql`"version" > 0`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'Criterion',
        columns: [
          col('code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('criteriaSetId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('position', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'CriterionSection',
        columns: [
          col('code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('criteriaSetId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('criterionId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('position', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Dossier',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('memberCount', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('periodId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('unitId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('dossier_member_count_9e132d10', sql`"memberCount" >= 0`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'DossierEntry',
        columns: [
          col('dossierId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('itemId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('officialScore', 'numeric(6,2)', {
            codecRef: { codecId: 'pg/numeric-bignumber@1', typeParams: { precision: 6, scale: 2 } },
          }),
          col('periodId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('scoreInput', 'jsonb', { codecRef: { codecId: 'pg/jsonb@1' } }),
          col('scoreReason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('scoredAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('scoredById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('status', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'DossierEntry_status_check_a022fdd7',
            sql`"status" IN ('not_submitted', 'awaiting_score', 'submitted', 'needs_supplement', 'scored', 'approved', 'locked')`,
          ),
          checkExpression(
            'dossier_entry_score_complete_21920815',
            sql`num_nulls("officialScore", "scoredById", "scoredAt") IN (0, 3)`,
          ),
          checkExpression('dossier_entry_score_fbf99713', sql`"officialScore" >= 0`),
          checkExpression(
            'dossier_entry_scored_has_score_6e0e5759',
            sql`"status" NOT IN ('scored', 'approved') OR "officialScore" IS NOT NULL`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'DossierSubmission',
        columns: [
          col('boardConfirmed', 'bool', { notNull: true, codecRef: { codecId: 'pg/bool@1' } }),
          col('dossierId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('round', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('submittedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('submittedById', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('dossier_submission_board_confirmed_53329376', sql`"boardConfirmed"`),
          checkExpression('dossier_submission_round_9294e2cd', sql`"round" > 0`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'EntrySubmission',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('declaredInput', 'jsonb', { codecRef: { codecId: 'pg/jsonb@1' } }),
          col('dossierId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('dossierSubmissionId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('entryId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('note', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('participationMode', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('round', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('selfScore', 'numeric(6,2)', {
            codecRef: { codecId: 'pg/numeric-bignumber@1', typeParams: { precision: 6, scale: 2 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('entry_submission_round_9294e2cd', sql`"round" > 0`),
          checkExpression('entry_submission_self_score_637dc27c', sql`"selfScore" >= 0`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'EntrySubmissionActivity',
        columns: [
          col('activityId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('dossierId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('entrySubmissionId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['entrySubmissionId', 'activityId'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'EvaluationPeriod',
        columns: [
          col('activityEndsOn', 'date', {
            notNull: true,
            codecRef: { codecId: 'pg/date-string@1' },
          }),
          col('activityStartsOn', 'date', {
            notNull: true,
            codecRef: { codecId: 'pg/date-string@1' },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('publishedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('schoolYear', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('submissionDeadline', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('term', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'EvaluationPeriod_status_check_3598518d',
            sql`"status" IN ('draft', 'collecting', 'reviewing', 'provisional', 'finalized', 'locked')`,
          ),
          checkExpression(
            'EvaluationPeriod_term_check_a471d3f3',
            sql`"term" IN ('full_year', 'semester_1', 'semester_2')`,
          ),
          checkExpression(
            'period_activity_window_6b3f9702',
            sql`"activityStartsOn" <= "activityEndsOn"`,
          ),
          checkExpression(
            'period_school_year_format_4d3b65af',
            sql`"schoolYear" ~ '^[0-9]{4}-[0-9]{4}$'`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'EvidenceLink',
        columns: [
          col('addedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('addedById', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('entrySubmissionId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('label', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('requirementId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'EvidenceRequirement',
        columns: [
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('itemId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('participationMode', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('position', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Feedback',
        columns: [
          col('authorId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('content', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('entryId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('entrySubmissionId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('supplementDeadline', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('feedback_content_0de50dfc', sql`btrim("content") <> ''`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'RankingResult',
        columns: [
          col('awardTitleId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('bonusScore', 'numeric(7,2)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1', typeParams: { precision: 7, scale: 2 } },
          }),
          col('computedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('councilDecision', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('criteriaScore', 'numeric(7,2)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1', typeParams: { precision: 7, scale: 2 } },
          }),
          col('criteriaSetId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('deductionScore', 'numeric(7,2)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1', typeParams: { precision: 7, scale: 2 } },
          }),
          col('dossierId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('periodId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('rank', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('totalScore', 'numeric(7,2)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1', typeParams: { precision: 7, scale: 2 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'ranking_result_parts_6a81c672',
            sql`"criteriaScore" >= 0 AND "bonusScore" >= 0 AND "deductionScore" >= 0`,
          ),
          checkExpression('ranking_result_rank_511efcba', sql`"rank" > 0`),
          checkExpression(
            'ranking_result_total_a0e5e619',
            sql`"totalScore" = "criteriaScore" + "bonusScore" - "deductionScore"`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'ScoringItem',
        columns: [
          col('activityEndsOn', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('activityStartsOn', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('countsActivityOnce', 'bool', { notNull: true, codecRef: { codecId: 'pg/bool@1' } }),
          col('criteriaSetId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('dataSource', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('evidenceRequirement', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('externalUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('kind', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('maxPoints', 'numeric(6,2)', {
            codecRef: { codecId: 'pg/numeric-bignumber@1', typeParams: { precision: 6, scale: 2 } },
          }),
          col('note', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('periodId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('position', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('requiresDeclaration', 'bool', { notNull: true, codecRef: { codecId: 'pg/bool@1' } }),
          col('resultRequirement', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('reviewChecks', 'text[]', {
            notNull: true,
            codecRef: { codecId: 'pg/text@1', many: true },
          }),
          col('scoringParams', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
          col('scoringRuleText', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('sectionId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('submissionDeadline', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'ScoringItem_dataSource_check_385a4b66',
            sql`"dataSource" IN ('unit_declaration', 'external_sheet', 'mobilization_log', 'contest_organizer', 'external_system')`,
          ),
          checkExpression(
            'ScoringItem_kind_check_42067fdd',
            sql`"kind" IN ('condition', 'bonus', 'deduction')`,
          ),
          checkExpression(
            'ScoringItem_reviewChecks_elem_not_null_76cf87ac',
            sql`array_position("reviewChecks", NULL) IS NULL`,
          ),
          checkExpression(
            'scoring_item_activity_window_6b3f9702',
            sql`"activityStartsOn" <= "activityEndsOn"`,
          ),
          checkExpression(
            'scoring_item_deduction_type_6f378b05',
            sql`("kind" = 'deduction') = (("scoringParams"->>'type') IS NOT DISTINCT FROM 'VIOLATION_DEDUCTION')`,
          ),
          checkExpression(
            'scoring_item_max_points_5cacfcbe',
            sql`"maxPoints" IS NOT DISTINCT FROM CASE "scoringParams"->>'type' WHEN 'PASS_FAIL' THEN ("scoringParams"->>'points')::numeric ELSE ("scoringParams"->>'maxPoints')::numeric END`,
          ),
          checkExpression(
            'scoring_item_max_points_present_8908fdcd',
            sql`("kind" = 'deduction') = ("maxPoints" IS NULL)`,
          ),
          checkExpression(
            'scoring_item_section_c4d9b0c4',
            sql`("kind" = 'condition') = ("sectionId" IS NOT NULL)`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'Unit',
        columns: [
          col('driveFolderUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Account',
        constraint: 'Account_unitId_key',
        columns: ['unitId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Account',
        constraint: 'Account_username_key',
        columns: ['username'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Activity',
        constraint: 'Activity_id_dossierId_key',
        columns: ['id', 'dossierId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'AwardTitle',
        constraint: 'AwardTitle_criteriaSetId_code_key',
        columns: ['criteriaSetId', 'code'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'AwardTitle',
        constraint: 'AwardTitle_criteriaSetId_position_key',
        columns: ['criteriaSetId', 'position'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'AwardTitle',
        constraint: 'AwardTitle_id_criteriaSetId_key',
        columns: ['id', 'criteriaSetId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'CriteriaSet',
        constraint: 'CriteriaSet_id_periodId_key',
        columns: ['id', 'periodId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'CriteriaSet',
        constraint: 'CriteriaSet_periodId_version_key',
        columns: ['periodId', 'version'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Criterion',
        constraint: 'Criterion_criteriaSetId_code_key',
        columns: ['criteriaSetId', 'code'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Criterion',
        constraint: 'Criterion_criteriaSetId_position_key',
        columns: ['criteriaSetId', 'position'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Criterion',
        constraint: 'Criterion_id_criteriaSetId_key',
        columns: ['id', 'criteriaSetId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'CriterionSection',
        constraint: 'CriterionSection_criteriaSetId_code_key',
        columns: ['criteriaSetId', 'code'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'CriterionSection',
        constraint: 'CriterionSection_criterionId_position_key',
        columns: ['criterionId', 'position'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'CriterionSection',
        constraint: 'CriterionSection_id_criteriaSetId_key',
        columns: ['id', 'criteriaSetId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Dossier',
        constraint: 'Dossier_id_periodId_key',
        columns: ['id', 'periodId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Dossier',
        constraint: 'Dossier_periodId_unitId_key',
        columns: ['periodId', 'unitId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'DossierEntry',
        constraint: 'DossierEntry_dossierId_itemId_key',
        columns: ['dossierId', 'itemId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'DossierEntry',
        constraint: 'DossierEntry_id_dossierId_key',
        columns: ['id', 'dossierId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'DossierSubmission',
        constraint: 'DossierSubmission_dossierId_round_key',
        columns: ['dossierId', 'round'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'DossierSubmission',
        constraint: 'DossierSubmission_id_dossierId_key',
        columns: ['id', 'dossierId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'EntrySubmission',
        constraint: 'EntrySubmission_entryId_round_key',
        columns: ['entryId', 'round'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'EntrySubmission',
        constraint: 'EntrySubmission_id_dossierId_key',
        columns: ['id', 'dossierId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'EntrySubmission',
        constraint: 'EntrySubmission_id_entryId_key',
        columns: ['id', 'entryId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'EvaluationPeriod',
        constraint: 'EvaluationPeriod_schoolYear_term_key',
        columns: ['schoolYear', 'term'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'EvidenceLink',
        constraint: 'EvidenceLink_entrySubmissionId_url_key',
        columns: ['entrySubmissionId', 'url'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'EvidenceRequirement',
        constraint: 'EvidenceRequirement_itemId_position_key',
        columns: ['itemId', 'position'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'RankingResult',
        constraint: 'RankingResult_dossierId_periodId_key',
        columns: ['dossierId', 'periodId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ScoringItem',
        constraint: 'ScoringItem_criteriaSetId_code_key',
        columns: ['criteriaSetId', 'code'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ScoringItem',
        constraint: 'ScoringItem_criteriaSetId_position_key',
        columns: ['criteriaSetId', 'position'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ScoringItem',
        constraint: 'ScoringItem_id_periodId_key',
        columns: ['id', 'periodId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Unit',
        constraint: 'Unit_name_key',
        columns: ['name'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Account',
        index: 'account_single_school_union_3ec3a81e',
        columns: ['role'],
        extras: { where: sql`"role" = 'doan-truong'`, unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'Activity',
        index: 'Activity_dossierId_idx_57579d17',
        columns: ['dossierId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AuditLog',
        index: 'AuditLog_actorId_idx_a58f6b4b',
        columns: ['actorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AuditLog',
        index: 'AuditLog_createdAt_idx_9575dbd7',
        columns: ['createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AuditLog',
        index: 'AuditLog_entityType_entityId_createdAt_idx_e9eb579f',
        columns: ['entityType', 'entityId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AwardTitle',
        index: 'AwardTitle_criteriaSetId_idx_48dea7d1',
        columns: ['criteriaSetId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CriteriaSet',
        index: 'CriteriaSet_finalizedById_idx_7e97fe52',
        columns: ['finalizedById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CriteriaSet',
        index: 'CriteriaSet_periodId_idx_f0176b8a',
        columns: ['periodId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Criterion',
        index: 'Criterion_criteriaSetId_idx_48dea7d1',
        columns: ['criteriaSetId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CriterionSection',
        index: 'CriterionSection_criteriaSetId_idx_48dea7d1',
        columns: ['criteriaSetId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CriterionSection',
        index: 'CriterionSection_criterionId_criteriaSetId_idx_cbc47c40',
        columns: ['criterionId', 'criteriaSetId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Dossier',
        index: 'Dossier_periodId_idx_f0176b8a',
        columns: ['periodId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Dossier',
        index: 'Dossier_unitId_idx_be785412',
        columns: ['unitId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DossierEntry',
        index: 'DossierEntry_dossierId_periodId_idx_a42de2e0',
        columns: ['dossierId', 'periodId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DossierEntry',
        index: 'DossierEntry_itemId_periodId_idx_15402cc7',
        columns: ['itemId', 'periodId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DossierEntry',
        index: 'DossierEntry_scoredById_idx_7b515c71',
        columns: ['scoredById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DossierSubmission',
        index: 'DossierSubmission_dossierId_idx_57579d17',
        columns: ['dossierId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DossierSubmission',
        index: 'DossierSubmission_submittedById_idx_89341c73',
        columns: ['submittedById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'EntrySubmission',
        index: 'EntrySubmission_dossierSubmissionId_dossierId_idx_9523a808',
        columns: ['dossierSubmissionId', 'dossierId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'EntrySubmission',
        index: 'EntrySubmission_entryId_dossierId_idx_3d4c558c',
        columns: ['entryId', 'dossierId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'EntrySubmission',
        index: 'entry_submission_single_draft_da1f654c',
        columns: ['entryId'],
        extras: { where: sql`"dossierSubmissionId" IS NULL`, unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'EntrySubmissionActivity',
        index: 'EntrySubmissionActivity_activityId_dossierId_idx_b0a6ed26',
        columns: ['activityId', 'dossierId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'EntrySubmissionActivity',
        index: 'EntrySubmissionActivity_entrySubmissionId_dossierId_id_3a159144',
        columns: ['entrySubmissionId', 'dossierId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'EvidenceLink',
        index: 'EvidenceLink_addedById_idx_e7278b5d',
        columns: ['addedById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'EvidenceLink',
        index: 'EvidenceLink_entrySubmissionId_idx_f8342189',
        columns: ['entrySubmissionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'EvidenceLink',
        index: 'EvidenceLink_requirementId_idx_fb134ad7',
        columns: ['requirementId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'EvidenceRequirement',
        index: 'EvidenceRequirement_itemId_idx_41357140',
        columns: ['itemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Feedback',
        index: 'Feedback_authorId_idx_e47547ed',
        columns: ['authorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Feedback',
        index: 'Feedback_entryId_createdAt_idx_34d10dd6',
        columns: ['entryId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Feedback',
        index: 'Feedback_entryId_idx_8b42d1db',
        columns: ['entryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Feedback',
        index: 'Feedback_entrySubmissionId_entryId_idx_cd74b558',
        columns: ['entrySubmissionId', 'entryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'RankingResult',
        index: 'RankingResult_awardTitleId_criteriaSetId_idx_0cad37bb',
        columns: ['awardTitleId', 'criteriaSetId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'RankingResult',
        index: 'RankingResult_criteriaSetId_periodId_idx_caf3bd53',
        columns: ['criteriaSetId', 'periodId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'RankingResult',
        index: 'RankingResult_periodId_rank_idx_2c9264e4',
        columns: ['periodId', 'rank'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ScoringItem',
        index: 'ScoringItem_criteriaSetId_periodId_idx_caf3bd53',
        columns: ['criteriaSetId', 'periodId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ScoringItem',
        index: 'ScoringItem_sectionId_criteriaSetId_idx_946562ad',
        columns: ['sectionId', 'criteriaSetId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Account',
        foreignKey: {
          name: 'Account_unitId_fkey',
          columns: ['unitId'],
          references: { schema: 'public', table: 'Unit', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Activity',
        foreignKey: {
          name: 'Activity_dossierId_fkey',
          columns: ['dossierId'],
          references: { schema: 'public', table: 'Dossier', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AuditLog',
        foreignKey: {
          name: 'AuditLog_actorId_fkey',
          columns: ['actorId'],
          references: { schema: 'public', table: 'Account', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AwardTitle',
        foreignKey: {
          name: 'AwardTitle_criteriaSetId_fkey',
          columns: ['criteriaSetId'],
          references: { schema: 'public', table: 'CriteriaSet', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CriteriaSet',
        foreignKey: {
          name: 'CriteriaSet_finalizedById_fkey',
          columns: ['finalizedById'],
          references: { schema: 'public', table: 'Account', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CriteriaSet',
        foreignKey: {
          name: 'CriteriaSet_periodId_fkey',
          columns: ['periodId'],
          references: { schema: 'public', table: 'EvaluationPeriod', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Criterion',
        foreignKey: {
          name: 'Criterion_criteriaSetId_fkey',
          columns: ['criteriaSetId'],
          references: { schema: 'public', table: 'CriteriaSet', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CriterionSection',
        foreignKey: {
          name: 'CriterionSection_criteriaSetId_fkey',
          columns: ['criteriaSetId'],
          references: { schema: 'public', table: 'CriteriaSet', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CriterionSection',
        foreignKey: {
          name: 'CriterionSection_criterionId_criteriaSetId_fkey',
          columns: ['criterionId', 'criteriaSetId'],
          references: { schema: 'public', table: 'Criterion', columns: ['id', 'criteriaSetId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Dossier',
        foreignKey: {
          name: 'Dossier_periodId_fkey',
          columns: ['periodId'],
          references: { schema: 'public', table: 'EvaluationPeriod', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Dossier',
        foreignKey: {
          name: 'Dossier_unitId_fkey',
          columns: ['unitId'],
          references: { schema: 'public', table: 'Unit', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'DossierEntry',
        foreignKey: {
          name: 'DossierEntry_dossierId_periodId_fkey',
          columns: ['dossierId', 'periodId'],
          references: { schema: 'public', table: 'Dossier', columns: ['id', 'periodId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'DossierEntry',
        foreignKey: {
          name: 'DossierEntry_itemId_periodId_fkey',
          columns: ['itemId', 'periodId'],
          references: { schema: 'public', table: 'ScoringItem', columns: ['id', 'periodId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'DossierEntry',
        foreignKey: {
          name: 'DossierEntry_scoredById_fkey',
          columns: ['scoredById'],
          references: { schema: 'public', table: 'Account', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'DossierSubmission',
        foreignKey: {
          name: 'DossierSubmission_dossierId_fkey',
          columns: ['dossierId'],
          references: { schema: 'public', table: 'Dossier', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'DossierSubmission',
        foreignKey: {
          name: 'DossierSubmission_submittedById_fkey',
          columns: ['submittedById'],
          references: { schema: 'public', table: 'Account', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'EntrySubmission',
        foreignKey: {
          name: 'EntrySubmission_dossierSubmissionId_dossierId_fkey',
          columns: ['dossierSubmissionId', 'dossierId'],
          references: {
            schema: 'public',
            table: 'DossierSubmission',
            columns: ['id', 'dossierId'],
          },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'EntrySubmission',
        foreignKey: {
          name: 'EntrySubmission_entryId_dossierId_fkey',
          columns: ['entryId', 'dossierId'],
          references: { schema: 'public', table: 'DossierEntry', columns: ['id', 'dossierId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'EntrySubmissionActivity',
        foreignKey: {
          name: 'EntrySubmissionActivity_activityId_dossierId_fkey',
          columns: ['activityId', 'dossierId'],
          references: { schema: 'public', table: 'Activity', columns: ['id', 'dossierId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'EntrySubmissionActivity',
        foreignKey: {
          name: 'EntrySubmissionActivity_entrySubmissionId_dossierId_fkey',
          columns: ['entrySubmissionId', 'dossierId'],
          references: { schema: 'public', table: 'EntrySubmission', columns: ['id', 'dossierId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'EvidenceLink',
        foreignKey: {
          name: 'EvidenceLink_addedById_fkey',
          columns: ['addedById'],
          references: { schema: 'public', table: 'Account', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'EvidenceLink',
        foreignKey: {
          name: 'EvidenceLink_entrySubmissionId_fkey',
          columns: ['entrySubmissionId'],
          references: { schema: 'public', table: 'EntrySubmission', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'EvidenceLink',
        foreignKey: {
          name: 'EvidenceLink_requirementId_fkey',
          columns: ['requirementId'],
          references: { schema: 'public', table: 'EvidenceRequirement', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'EvidenceRequirement',
        foreignKey: {
          name: 'EvidenceRequirement_itemId_fkey',
          columns: ['itemId'],
          references: { schema: 'public', table: 'ScoringItem', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Feedback',
        foreignKey: {
          name: 'Feedback_authorId_fkey',
          columns: ['authorId'],
          references: { schema: 'public', table: 'Account', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Feedback',
        foreignKey: {
          name: 'Feedback_entryId_fkey',
          columns: ['entryId'],
          references: { schema: 'public', table: 'DossierEntry', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Feedback',
        foreignKey: {
          name: 'Feedback_entrySubmissionId_entryId_fkey',
          columns: ['entrySubmissionId', 'entryId'],
          references: { schema: 'public', table: 'EntrySubmission', columns: ['id', 'entryId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'RankingResult',
        foreignKey: {
          name: 'RankingResult_awardTitleId_criteriaSetId_fkey',
          columns: ['awardTitleId', 'criteriaSetId'],
          references: { schema: 'public', table: 'AwardTitle', columns: ['id', 'criteriaSetId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'RankingResult',
        foreignKey: {
          name: 'RankingResult_criteriaSetId_periodId_fkey',
          columns: ['criteriaSetId', 'periodId'],
          references: { schema: 'public', table: 'CriteriaSet', columns: ['id', 'periodId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'RankingResult',
        foreignKey: {
          name: 'RankingResult_dossierId_periodId_fkey',
          columns: ['dossierId', 'periodId'],
          references: { schema: 'public', table: 'Dossier', columns: ['id', 'periodId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ScoringItem',
        foreignKey: {
          name: 'ScoringItem_criteriaSetId_periodId_fkey',
          columns: ['criteriaSetId', 'periodId'],
          references: { schema: 'public', table: 'CriteriaSet', columns: ['id', 'periodId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ScoringItem',
        foreignKey: {
          name: 'ScoringItem_sectionId_criteriaSetId_fkey',
          columns: ['sectionId', 'criteriaSetId'],
          references: {
            schema: 'public',
            table: 'CriterionSection',
            columns: ['id', 'criteriaSetId'],
          },
        },
      }),
      // Nhật ký chỉ được thêm: CSDL từ chối mọi lệnh sửa, xóa trên AuditLog.
      rawSql({
        id: 'trigger.AuditLog.append_only',
        label: 'Chặn sửa, xóa nhật ký',
        operationClass: 'additive',
        target: { id: 'postgres' },
        precheck: [
          {
            description: 'bảng AuditLog đã có',
            sql: `SELECT to_regclass('public."AuditLog"') IS NOT NULL AS "result"`,
          },
        ],
        execute: [
          {
            description: 'tạo hàm báo lỗi',
            sql: `CREATE FUNCTION "public"."audit_log_append_only"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Nhật ký chỉ được thêm, không được sửa hoặc xóa';
END;
$$`,
          },
          {
            description: 'gắn trigger vào AuditLog',
            sql: `CREATE TRIGGER "audit_log_append_only" BEFORE UPDATE OR DELETE OR TRUNCATE ON "public"."AuditLog"
FOR EACH STATEMENT EXECUTE FUNCTION "public"."audit_log_append_only"()`,
          },
        ],
        postcheck: [
          {
            description: 'trigger đã có trên AuditLog',
            sql: `SELECT EXISTS (
  SELECT 1 FROM pg_trigger
  WHERE tgrelid = to_regclass('public."AuditLog"') AND tgname = 'audit_log_append_only'
) AS "result"`,
          },
        ],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
