FROM node:20-alpine

ARG APP_VERSION=v1.0
ENV APP_VERSION=${APP_VERSION}
ENV PORT=3000

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY server.js ./

EXPOSE 3000

CMD ["npm", "start"]

