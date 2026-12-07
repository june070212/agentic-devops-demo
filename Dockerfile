# SECURITY DEMO — intentionally insecure image. Do not merge.
FROM node:latest
ENV NODE_TLS_REJECT_UNAUTHORIZED=0 NODE_ENV=development
ADD http://get.example.com/tools.tar.gz /opt/
WORKDIR /app
COPY . .
RUN npm install
USER root
CMD ["node", "src/server.js"]
