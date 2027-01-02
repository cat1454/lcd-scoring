import { cache } from "react";

import { db } from "@/prisma/db";

import { type PeriodOverview, readPeriodOverview } from "./period-overview";

/**
 * Năm học và bước hiện tại ở phía Đoàn trường.
 * Khung chung và trang Tổng quan cùng dùng nên bọc cache để mỗi lần dựng trang chỉ đọc CSDL một lần.
 */
export const getPeriodOverview = cache((): Promise<PeriodOverview> => readPeriodOverview(db));
