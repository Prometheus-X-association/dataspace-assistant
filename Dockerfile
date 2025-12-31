FROM node:lts
ARG FILE

#pnpm
RUN npm install -g pnpm
RUN npm install -g rimraf

#/usr/src/app as workdir
WORKDIR /usr/app

COPY src/ src/
COPY $FILE src/configs/agent.yaml
COPY package.json .
COPY tsconfig.json .

RUN pnpm i

#Command to run the application
CMD ["sh", "-c", "pnpm run build && pnpm run start"]
