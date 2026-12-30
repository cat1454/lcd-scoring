"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { AccountTable } from "./account-table";
import { CreateAccountForm, UNIT_FIELD_ID } from "./create-account-form";
import type { Credentials, LcdAccount, UnitOption } from "./lcd-accounts";
import { PasswordNotice } from "./password-notice";
import { searchAccounts } from "./search";

interface AccountManagerProps {
  accounts: LcdAccount[];
  unitsWithoutAccount: UnitOption[];
}

export function AccountManager({ accounts, unitsWithoutAccount }: AccountManagerProps) {
  const [query, setQuery] = useState("");
  /** Mật khẩu vừa sinh, giữ tới khi người dùng đóng, vì cấp liền nhiều tài khoản thì cần đủ mọi mật khẩu. */
  const [issued, setIssued] = useState<Credentials[]>([]);

  const withdraw = (username: string) => setIssued((list) => list.filter((item) => item.username !== username));
  const announce = (credentials: Credentials) => {
    withdraw(credentials.username);
    setIssued((list) => [credentials, ...list]);
  };

  return (
    <>
      <PageHeader
        title="Tài khoản Liên chi đoàn"
        description="Đoàn trường cấp tài khoản, mỗi tài khoản ứng với một Liên chi đoàn"
        actions={
          unitsWithoutAccount.length > 0 && (
            <Button onClick={() => document.getElementById(UNIT_FIELD_ID)?.focus()}>
              <Plus className="size-4" aria-hidden /> Cấp tài khoản
            </Button>
          )
        }
      />
      {issued.map((credentials) => (
        <PasswordNotice key={credentials.password} credentials={credentials} onClose={() => withdraw(credentials.username)} />
      ))}
      <Input
        type="search"
        aria-label="Tìm Liên chi đoàn"
        placeholder="Tìm Liên chi đoàn…"
        className="mb-4 max-w-sm"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <AccountTable
        accounts={searchAccounts(accounts, query)}
        emptyMessage={accounts.length === 0 ? "Chưa cấp tài khoản nào." : "Không có Liên chi đoàn nào khớp."}
        onPasswordReset={announce}
      />
      <CreateAccountForm units={unitsWithoutAccount} onCreated={announce} />
    </>
  );
}
