import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { requirePageUser } from "@/modules/auth";
import { db } from "@/prisma/db";

import { getLcdUnits } from "../lcd-units";
import { readRankingBoard } from "../ranking-board";
import { toRankingViewData } from "../view-model";
import { CouncilDecisionNotice } from "./council-decision-notice";
import { MissingPanel } from "./missing-panel";
import { RankingPublishShell } from "./ranking-publish-shell";
import { RankingReopenShell } from "./ranking-reopen-shell";
import { RankingSummary } from "./ranking-summary";
import { RankingTable } from "./ranking-table";

/** Màn Xếp loại của Đoàn trường (wireframe 07). Đặt trong Suspense vì chờ phiên đăng nhập và dữ liệu kỳ. */
export async function RankingScreen() {
  await requirePageUser("doan-truong");
  const board = await readRankingBoard(db, getLcdUnits());

  if (!board) {
    return (
      <>
        <PageHeader title="Xếp loại" />
        <div className="surface px-6 py-12 text-center text-sm text-muted-foreground">
          <p>Chưa có kỳ đánh giá hoặc chưa chốt bộ tiêu chí cho năm học này.</p>
          <p className="mt-2">
            Hãy chốt bộ tiêu chí ở mục{" "}
            <Link href="/doan-truong/thang-diem" className="font-medium text-primary underline">
              Thang điểm
            </Link>{" "}
            trước khi xem xếp loại.
          </p>
        </div>
      </>
    );
  }

  const view = toRankingViewData(board);
  const summarySlot = (
    <RankingSummary awardTitles={view.awardTitles} quota={view.quota} councilCase={view.councilCase} />
  );
  const tableSlot = <RankingTable rows={view.rows} />;

  if (!view.isPublished && view.missing.length === 0) {
    return (
      <RankingPublishShell
        key={view.version}
        schoolYearLabel={view.schoolYearLabel}
        description={view.description}
        openedVersion={view.version}
        councilCase={view.councilCase}
        summarySlot={summarySlot}
        tableSlot={tableSlot}
      />
    );
  }

  if (view.publishedAt !== null) {
    return (
      <RankingReopenShell
        key={view.publishedAt}
        periodId={view.periodId}
        publishedAt={view.publishedAt}
        schoolYearLabel={view.schoolYearLabel}
        description={view.description}
        summarySlot={summarySlot}
        councilDecisionSlot={<CouncilDecisionNotice decisions={view.councilDecisions} />}
        tableSlot={tableSlot}
      />
    );
  }

  return (
    <>
      <PageHeader title="Xếp loại" description={view.description} />
      {summarySlot}
      {view.missing.length > 0 && <MissingPanel missing={view.missing} />}
      {tableSlot}
    </>
  );
}
