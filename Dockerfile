FROM node:22-alpine
WORKDIR /app
COPY --chown=node:node . .
RUN mkdir -p /data && chown node:node /data
ENV DATA_DIR=/data PORT=3000
USER node
EXPOSE 3000
VOLUME /data
CMD ["node", "server.js"]
