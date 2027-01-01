FROM node:24-alpine

RUN npm i -g pnpm@12

WORKDIR /app

COPY . ./

RUN pnpm install

EXPOSE 1996

CMD [ "pnpm", "start" ]