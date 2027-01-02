# Image cho ứng dụng Next.js (output: "standalone").
#   run   (mặc định)  chỉ có phần cần để chạy web
#   tools             có mã nguồn và Prisma CLI, để tạo bảng và tạo tài khoản Đoàn trường
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# Bộ nhớ đệm của npm nằm ngoài image, cho nhẹ và để lần build sau nhanh hơn.
RUN --mount=type=cache,target=/root/.npm npm ci

FROM deps AS tools
COPY . .

FROM tools AS build
# Địa chỉ gốc của trang, ghi vào thẻ xem trước khi gửi link lúc build; để trống thì thẻ không có ảnh.
ARG SITE_URL=""
# Chỉ để nạp cấu hình khi build; địa chỉ thật truyền vào lúc chạy.
RUN DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build npm run build

FROM node:24-alpine AS run
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
COPY --from=build /app/public ./public
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
CMD ["node", "server.js"]
