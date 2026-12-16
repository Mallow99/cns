FROM node:24-slim

WORKDIR /app

COPY package.json serve.mjs demo.mjs ./
COPY arena ./arena
COPY content ./content
COPY core ./core
COPY host ./host

RUN mkdir -p /app/local

ENV NODE_ENV=production
ENV PORT=4187
ENV CNS_HOST=0.0.0.0
ENV CNS_SEATS_FILE=/app/local/seats.sqlite

EXPOSE 4187

CMD ["node", "serve.mjs"]
