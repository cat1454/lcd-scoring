"use client";

import { useState } from "react";

import { UnitLogo } from "@/components/layout/unit-logo";
import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

import type { Credentials, LcdAccount } from "./lcd-accounts";
import { DriveFolderForm, ResetPasswordForm } from "./row-forms";

const COLUMNS = ["Liên chi đoàn", "Tên đăng nhập", "Thư mục Drive", "Trạng thái", "Đăng nhập gần nhất"];
const LINK_STYLES = "rounded-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50";
const DATE_FORMAT = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh",
});

type RowForm = "password" | "folder";

interface AccountTableProps {
  accounts: LcdAccount[];
  emptyMessage: string;
  onPasswordReset: (credentials: Credentials) => void;
}

export function AccountTable({ accounts, emptyMessage, onPasswordReset }: AccountTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {COLUMNS.map((label) => <TableHead key={label}>{label}</TableHead>)}
          <TableHead><span className="sr-only">Thao tác</span></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {accounts.length === 0 && (
          <TableRow>
            <TableCell colSpan={COLUMNS.length + 1} className="py-8 text-center text-muted-foreground">{emptyMessage}</TableCell>
          </TableRow>
        )}
        {accounts.map((account) => <AccountRow key={account.id} account={account} onPasswordReset={onPasswordReset} />)}
      </TableBody>
    </Table>
  );
}

interface AccountRowProps {
  account: LcdAccount;
  onPasswordReset: (credentials: Credentials) => void;
}

/** Mỗi hàng giữ form riêng, để lưu xong hàng này không đóng form đang nhập ở hàng khác. */
function AccountRow({ account, onPasswordReset }: AccountRowProps) {
  const [openedForm, setOpenedForm] = useState<RowForm | null>(null);
  const close = () => setOpenedForm(null);

  return (
    <>
      <AccountCells account={account} isLocked={openedForm !== null} onOpenForm={setOpenedForm} />
      {openedForm && (
        <TableRow>
          <TableCell colSpan={COLUMNS.length + 1} className="bg-muted px-4 py-4">
            {openedForm === "password" ? (
              <ResetPasswordForm
                account={account}
                onCancel={close}
                onDone={(credentials) => {
                  close();
                  onPasswordReset(credentials);
                }}
              />
            ) : (
              <DriveFolderForm account={account} onCancel={close} onDone={close} />
            )}
          </TableCell>
        </TableRow>
      )}
    </>
  );
}

interface AccountCellsProps {
  account: LcdAccount;
  /** Đang mở form thì phải lưu hoặc hủy trước, để không bỏ dở yêu cầu đang gửi. */
  isLocked: boolean;
  onOpenForm: (form: RowForm) => void;
}

function AccountCells({ account, isLocked, onOpenForm }: AccountCellsProps) {
  const { unitId, unitName, username, driveFolderUrl, lastLoginAt } = account;

  return (
    <TableRow>
      <TableCell className="font-semibold">
        <div className="flex items-center gap-3">
          <UnitLogo unitId={unitId} className="size-8" />
          {unitName}
        </div>
      </TableCell>
      <TableCell>{username}</TableCell>
      <TableCell className="whitespace-nowrap">
        {driveFolderUrl && (
          <a href={driveFolderUrl} target="_blank" rel="noreferrer" aria-label={`Mở thư mục Drive của ${unitName}`} className={LINK_STYLES}>
            Mở thư mục
          </a>
        )}
        <button
          type="button"
          aria-label={`Đổi link thư mục của ${unitName}`}
          disabled={isLocked}
          onClick={() => onOpenForm("folder")}
          className={cn(LINK_STYLES, "font-normal text-muted-foreground", driveFolderUrl && "ml-3")}
        >
          Đổi link
        </button>
      </TableCell>
      <TableCell>
        {lastLoginAt ? <StatusBadge tone="success">Đang dùng</StatusBadge> : <StatusBadge tone="neutral">Chưa đăng nhập</StatusBadge>}
      </TableCell>
      <TableCell className="tabular-nums">{lastLoginAt ? DATE_FORMAT.format(lastLoginAt) : "—"}</TableCell>
      <TableCell className="text-right whitespace-nowrap">
        <button
          type="button"
          aria-label={`Đặt lại mật khẩu của ${unitName}`}
          disabled={isLocked}
          onClick={() => onOpenForm("password")}
          className={LINK_STYLES}
        >
          Đặt lại mật khẩu
        </button>
      </TableCell>
    </TableRow>
  );
}
