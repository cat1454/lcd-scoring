import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import type { ImportIssue } from "../types";

/** Danh sách lỗi trong file, để người nhập sửa một lần rồi chọn lại. */
export function IssueTable({ issues }: { issues: ImportIssue[] }) {
  return (
    <section role="alert">
      <h2 className="mb-1 text-lg font-semibold">File có {issues.length} lỗi, chưa chốt được</h2>
      <p className="mb-3 text-sm text-muted-foreground">Sửa trong Excel, lưu lại rồi chọn lại file.</p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Sheet</TableHead>
            <TableHead className="text-right">Dòng</TableHead>
            <TableHead>Lý do</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {issues.map(({ sheet, row, message }, index) => (
            <TableRow key={index}>
              <TableCell className="whitespace-nowrap">{sheet || "Cả file"}</TableCell>
              <TableCell className="text-right tabular-nums">{row ?? "–"}</TableCell>
              <TableCell>{message}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
}
